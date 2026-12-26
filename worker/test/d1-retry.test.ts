import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../src/db/client";
import { D1_RETRY, inD1Invocation, isReadOnly, retryingD1, retryWait, transientD1Error, withD1Retry, withoutD1Retry } from "../src/db/retry";
import { forms, subscribers, submissions, usageDaily } from "../src/db/schema";
import { claimCount } from "../src/email/budget";
import worker from "../src/index";
import { withQueryBudget } from "../src/lib/query-budget";
import { newFormId, newId } from "../src/lib/ids";
import { recordError } from "../src/ops/errors";
import { createForm, db, mockFetch, randomIp, waitFor } from "./helpers";

/** D1's errors as the binding throws them: the reason prefixed, and again as the cause. */
const d1Error = (reason: string) => new Error(`D1_ERROR: ${reason}`, { cause: new Error(reason) });
const OVERLOADED = "D1 DB is overloaded. Requests queued for too long.";
const CONNECTION_LOST = "Network connection lost.";

interface Send {
  sql: string;
  values: unknown[];
}

/**
 * A D1 binding over the test database whose next sends fail with the errors queued in `failures` (or every
 * send with `always`), recording each send: a statement's SQL and values, or one entry for a whole batch.
 */
function flakyD1() {
  const sent: Send[] = [];
  const failures: Error[] = [];
  let always: Error | null = null;
  const real = new WeakMap<object, D1PreparedStatement>();
  const send = async <T>(entry: Send, run: () => Promise<T>): Promise<T> => {
    sent.push(entry);
    const failure = failures.shift() ?? always;
    if (failure) throw failure;
    return run();
  };
  const wrap = (statement: D1PreparedStatement, query: string, values: unknown[] = []): D1PreparedStatement => {
    const entry = () => ({ sql: query, values });
    const wrapped = {
      bind: (...bound: unknown[]) => wrap(statement.bind(...bound), query, bound),
      first: (column?: string) => send(entry(), () => (column === undefined ? statement.first() : statement.first(column))),
      all: () => send(entry(), () => statement.all()),
      run: () => send(entry(), () => statement.run()),
      raw: (options?: { columnNames?: boolean }) => send(entry(), () => statement.raw(options as { columnNames: true })),
    } as unknown as D1PreparedStatement;
    real.set(wrapped, statement);
    return wrapped;
  };
  const DB = {
    prepare: (query: string) => wrap(env.DB.prepare(query), query),
    batch: (list: D1PreparedStatement[]) => send({ sql: `batch of ${list.length}`, values: [] }, () => env.DB.batch(list.map((s) => real.get(s) ?? s))),
    exec: (query: string) => env.DB.exec(query),
    dump: () => env.DB.dump(),
    withSession: (...args: Parameters<D1Database["withSession"]>) => env.DB.withSession(...args),
  } as unknown as D1Database;
  return {
    DB,
    sent,
    failNext: (...errors: Error[]) => failures.push(...errors),
    failAlways: (error: Error) => (always = error),
  };
}

/** A retrying binding over a flaky one, whose waits are recorded instead of waited. */
function setup() {
  const flaky = flakyD1();
  const waits: number[] = [];
  const DB = retryingD1(flaky.DB, { wait: async (ms) => void waits.push(ms) });
  return { ...flaky, waits, DB, db: getDb({ DB }) };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

const warned = (message: string) => warn.mock.calls.filter((args: unknown[]) => args[0] === message).map((args: unknown[]) => args[1] as Record<string, unknown>);

let counter = 0;
const uniqueEmail = () => `owner${Date.now()}${counter++}@retry.dev`;

describe("which failures are retried", () => {
  it("finds D1's reason behind Drizzle's \"Failed query\" wrapper, and says whether it ran", () => {
    const wrapped = new Error('Failed query: select "id" from "forms" where "forms"."owner_email" = ?\nparams: a@b.dev', { cause: d1Error(OVERLOADED) });
    expect(transientD1Error(wrapped)).toEqual({ kind: "not_run", reason: OVERLOADED });
    expect(transientD1Error(d1Error("D1 DB is overloaded. Too many requests queued."))?.kind).toBe("not_run");
    expect(transientD1Error(d1Error("Cannot resolve D1 DB due to transient issue on remote node."))?.kind).toBe("not_run");
    expect(transientD1Error(d1Error(CONNECTION_LOST))?.kind).toBe("maybe_run");
    expect(transientD1Error(d1Error("D1 DB reset because its code was updated."))?.kind).toBe("maybe_run");
  });

  it("leaves alone errors that another try wouldn't fix", () => {
    expect(transientD1Error(d1Error("UNIQUE constraint failed: forms.owner_email: SQLITE_CONSTRAINT"))).toBeNull();
    // Our own queries being too heavy: sending them again only adds to it.
    expect(transientD1Error(d1Error("D1 DB is overloaded. Too many resources consumed within a 10 second window"))).toBeNull();
    expect(transientD1Error(d1Error("D1 DB exceeded its CPU time limit and was reset."))).toBeNull();
    expect(transientD1Error(new Error("Too many API requests by single Worker invocation."))).toBeNull();
    expect(transientD1Error("D1 DB is overloaded. Requests queued for too long.")).toBeNull();
  });

  it("tells reads from statements that may write", () => {
    expect(isReadOnly('select "id" from "forms" where "forms"."owner_email" = ?')).toBe(true);
    expect(isReadOnly("SELECT 1 FROM usage_daily WHERE scope = ?1")).toBe(true);
    expect(isReadOnly("with recent as (select id from submissions) select count(*) from recent")).toBe(true);
    expect(isReadOnly('select "updated_at" from "user"')).toBe(true);
    expect(isReadOnly("INSERT INTO usage_daily (scope) VALUES (?1) RETURNING emails")).toBe(false);
    expect(isReadOnly('update "forms" set "status" = ?')).toBe(false);
    expect(isReadOnly("with old as (select id from forms) delete from submissions where form_id in old")).toBe(false);
    // A false "write" only costs a retry.
    expect(isReadOnly("select replace(name, 'a', 'b') from forms")).toBe(false);
  });

  it("waits longer before each retry, with jitter", () => {
    expect(retryWait(1, 0)).toBe(D1_RETRY.baseWaitMs);
    expect(retryWait(1, 1)).toBe(2 * D1_RETRY.baseWaitMs);
    expect(retryWait(2, 0)).toBe(3 * D1_RETRY.baseWaitMs);
    expect(retryWait(2, 1)).toBe(6 * D1_RETRY.baseWaitMs);
  });
});

describe("a retrying binding", () => {
  it("answers a read that failed once from its second try, and logs that it did", async () => {
    const t = setup();
    const ownerEmail = uniqueEmail();
    const form = await createForm({ userId: null, ownerEmail, status: "active" });
    // The query that failed at 03:00 on 20 Dec, through Drizzle as the submit route sends it.
    t.failNext(d1Error(OVERLOADED));
    const found = await t.db.select().from(forms).where(and(eq(forms.ownerEmail, ownerEmail), eq(forms.kind, "form"))).get();
    expect(found?.id).toBe(form.id);
    expect(t.sent).toHaveLength(2);
    expect(t.waits).toHaveLength(1);
    expect(t.waits[0]).toBeGreaterThanOrEqual(150);
    expect(t.waits[0]).toBeLessThanOrEqual(300);
    const [rescued] = warned("D1 query succeeded on a retry");
    expect(rescued).toMatchObject({ attempts: 2, reason: OVERLOADED, statement: "read" });
    expect(rescued!.query).toBe("select forms");
    // Placeholders only: never what was bound to them.
    expect(JSON.stringify(rescued)).not.toContain(ownerEmail);
  });

  it("gives up after three tries and throws what it would have thrown without retries", async () => {
    const t = setup();
    t.failAlways(d1Error(OVERLOADED));
    const failed = await t.db.select().from(forms).where(eq(forms.ownerEmail, uniqueEmail())).get().catch((error: unknown) => error as Error);
    expect(failed).toBeInstanceOf(Error);
    expect((failed as Error).message).toMatch(/^Failed query: select/);
    expect(transientD1Error(failed)?.reason).toBe(OVERLOADED);
    expect(t.sent).toHaveLength(3);
    expect(t.waits).toHaveLength(2);
    expect(t.waits[1]).toBeGreaterThanOrEqual(450);
    expect(t.waits[1]).toBeLessThanOrEqual(900);
    expect(warned("D1 query failed and wasn't retried")).toEqual([expect.objectContaining({ why: "no tries left", attempts: 3, reason: OVERLOADED })]);
  });

  it("doesn't retry an error that isn't transient", async () => {
    const t = setup();
    const form = await createForm();
    // A real constraint failure from D1, not a faked one.
    const again = await t.db
      .insert(forms)
      .values({ id: form.id, userId: form.userId, name: "Twin", createdAt: Date.now() })
      .catch((error: Error) => error);
    expect(String((again as Error).cause)).toMatch(/UNIQUE constraint failed/);
    expect(t.sent).toHaveLength(1);
    expect(t.waits).toHaveLength(0);
    expect(warn).not.toHaveBeenCalled();
  });

  it("retries a read on a failure that may have run, but never a write", async () => {
    const t = setup();
    t.failNext(d1Error(CONNECTION_LOST));
    expect(await t.DB.prepare("SELECT 1 AS one").first("one")).toBe(1);
    expect(t.sent).toHaveLength(2);

    // A counter claim is not safe to send twice: if the first one ran, the count would go up by two.
    const scope = `retry_test_${newId()}`;
    t.failNext(d1Error(CONNECTION_LOST));
    await expect(claimCount(t.DB, scope, "all", "2090-01-01", 10)).rejects.toThrow(CONNECTION_LOST);
    expect(t.sent).toHaveLength(3);
    expect(warned("D1 query failed and wasn't retried")).toEqual([expect.objectContaining({ why: "a write that may have run", statement: "write", attempts: 1 })]);
  });

  it("retries a write that D1 turned away before running it, and it lands once", async () => {
    const t = setup();
    const scope = `retry_test_${newId()}`;
    t.failNext(d1Error(OVERLOADED), d1Error("Cannot resolve D1 DB due to transient issue on remote node."));
    expect(await claimCount(t.DB, scope, "all", "2090-01-01", 10)).toBe(1);
    expect(t.sent).toHaveLength(3);
    const row = await db().select().from(usageDaily).where(eq(usageDaily.scope, scope)).get();
    expect(row?.emails).toBe(1);
  });

  it("retries a batch as a whole: a submission and its count are stored once", async () => {
    const t = setup();
    const form = await createForm();
    const id = newId();
    const day = `2090-${String(1 + (counter++ % 12)).padStart(2, "0")}-01`;
    t.failNext(d1Error("D1 DB is overloaded. Too many requests queued."));
    await t.db.batch([
      t.db.insert(submissions).values({ id, formId: form.id, data: { message: "hi" }, meta: { ipHash: null, country: null, userAgent: "node", referrer: null, special: {}, spamReasons: [] }, spamScore: 0, status: "ok", createdAt: Date.now() }),
      t.db
        .insert(usageDaily)
        .values({ scope: "form", scopeId: form.id, day, submissions: 1 })
        .onConflictDoUpdate({ target: [usageDaily.scope, usageDaily.scopeId, usageDaily.day], set: { submissions: sql`${usageDaily.submissions} + 1` } }),
    ]);
    expect(t.sent.map((s) => s.sql)).toEqual(["batch of 2", "batch of 2"]);
    expect(warned("D1 query succeeded on a retry")).toEqual([expect.objectContaining({ statement: "write", query: "batch: insert submissions; insert usage_daily" })]);
    expect(await db().select().from(submissions).where(eq(submissions.formId, form.id)).all()).toHaveLength(1);
    expect((await db().select().from(usageDaily).where(and(eq(usageDaily.scopeId, form.id), eq(usageDaily.day, day))).get())?.submissions).toBe(1);
  });

  it("doesn't start a retry more than five seconds after the query's first try began", async () => {
    const t = setup();
    let clock = Date.UTC(2090, 0, 1);
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    // The first try spends most of the window queued before D1 turns it away.
    const flakyPrepare = t.DB.prepare("SELECT 1 AS one");
    t.failNext(d1Error(OVERLOADED));
    const original = t.sent.push.bind(t.sent);
    t.sent.push = (...entries: Send[]) => {
      clock += 4_900;
      return original(...entries);
    };
    await expect(flakyPrepare.first()).rejects.toThrow(OVERLOADED);
    expect(t.sent).toHaveLength(1);
    expect(warned("D1 query failed and wasn't retried")).toEqual([expect.objectContaining({ why: "out of time" })]);
  });

  it("makes at most four retries in one invocation, across all its queries", async () => {
    const t = setup();
    const outcome = await inD1Invocation(async () => {
      t.failNext(d1Error(OVERLOADED), d1Error(OVERLOADED));
      await t.DB.prepare("SELECT 1").first();
      t.failNext(d1Error(OVERLOADED), d1Error(OVERLOADED));
      await t.DB.prepare("SELECT 2").first();
      t.failNext(d1Error(OVERLOADED));
      return t.DB.prepare("SELECT 3")
        .first()
        .catch((error: Error) => error);
    });
    expect(outcome).toBeInstanceOf(Error);
    expect(t.sent.map((s) => s.sql)).toEqual(["SELECT 1", "SELECT 1", "SELECT 1", "SELECT 2", "SELECT 2", "SELECT 2", "SELECT 3"]);
    expect(warned("D1 query failed and wasn't retried")).toEqual([expect.objectContaining({ why: "no retries left in this invocation", attempts: 1 })]);

    // A new invocation has its own allowance.
    t.failNext(d1Error(OVERLOADED));
    await expect(inD1Invocation(() => t.DB.prepare("SELECT 4").first())).resolves.toBeTruthy();
  });
});

describe("retries under a query budget", () => {
  it("counts every try", async () => {
    const t = setup();
    const budget = withQueryBudget({ ...env, DB: t.DB }, 50);
    t.failNext(d1Error(OVERLOADED));
    await budget.env.DB.prepare("SELECT 1").first();
    expect(budget.used()).toBe(2);
    expect(t.sent).toHaveLength(2);
    // The budget's binding still retries with the same waits.
    expect(t.waits).toHaveLength(1);
  });

  it("doesn't retry into the safety margin kept for bookkeeping", async () => {
    const t = setup();
    // 50 queries, 5 in reserve, 44 used: room for one more.
    const budget = withQueryBudget({ ...env, DB: t.DB }, 50, 44);
    t.failNext(d1Error(OVERLOADED));
    await expect(budget.env.DB.prepare("SELECT 1").first()).rejects.toThrow(OVERLOADED);
    expect(budget.used()).toBe(45);
    expect(budget.has(1)).toBe(false);
    expect(warned("D1 query failed and wasn't retried")).toEqual([expect.objectContaining({ why: "query budget spent" })]);
  });

  it("counts a batch's statements on each try, and retries it only if they all fit again", async () => {
    const t = setup();
    const budget = withQueryBudget({ ...env, DB: t.DB }, 50, 36);
    const run = () => budget.env.DB.batch([budget.env.DB.prepare("SELECT 1"), budget.env.DB.prepare("SELECT 2"), budget.env.DB.prepare("SELECT 3")]);
    t.failNext(d1Error(OVERLOADED));
    await run();
    expect(budget.used()).toBe(42);
    t.failNext(d1Error(OVERLOADED));
    await expect(run()).rejects.toThrow(OVERLOADED);
    expect(budget.used()).toBe(45);
  });

  it("doesn't retry at all on a binding that wasn't made to", async () => {
    const flaky = flakyD1();
    const budget = withQueryBudget({ ...env, DB: flaky.DB }, 50);
    flaky.failNext(d1Error(OVERLOADED));
    await expect(budget.env.DB.prepare("SELECT 1").first()).rejects.toThrow(OVERLOADED);
    expect(budget.used()).toBe(1);
  });
});

describe("the env for a request", () => {
  it("is the same object each time, and values written to it land on the env underneath", () => {
    const base = { ...env };
    const wrapped = withD1Retry(base);
    expect(withD1Retry(base)).toBe(wrapped);
    expect(withD1Retry(wrapped)).toBe(wrapped);
    expect(wrapped.DB).not.toBe(base.DB);
    expect(wrapped.APP_URL).toBe(base.APP_URL);
    wrapped.APP_URL = "https://forms.example.org";
    expect(base.APP_URL).toBe("https://forms.example.org");
    expect(withoutD1Retry(wrapped).DB).toBe(base.DB);
    expect(withoutD1Retry(base)).toBe(base);
  });
});

describe("the error recorder", () => {
  it("doesn't retry, and sends the alert that needs no database", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const http = mockFetch();
    const flaky = flakyD1();
    flaky.failAlways(d1Error(OVERLOADED));
    const report = { source: "worker" as const, name: "Error", message: "boom", context: { where: "submit" } };
    expect(await recordError(withD1Retry({ ...env, DB: flaky.DB }), report, Date.UTC(2092, 0, 1))).toBeNull();
    expect(flaky.sent).toHaveLength(1);
    await waitFor(async () => http.to("alerts.example.com").length === 1);
  });
});

describe("a visitor's post while D1 stalls", () => {
  async function post(path: string, body: unknown, DB: D1Database) {
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      new Request(`https://sendm8.test${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), "user-agent": "node" },
        body: JSON.stringify(body),
      }),
      { ...env, DB },
      ctx,
    );
    await waitOnExecutionContext(ctx);
    return response;
  }

  it("stores a message to an email endpoint when the form lookup fails once", async () => {
    mockFetch();
    const ownerEmail = uniqueEmail();
    const form = await createForm({ userId: null, ownerEmail, status: "active" });
    const flaky = flakyD1();
    flaky.failNext(d1Error(OVERLOADED));
    const response = await post(`/f/${ownerEmail}`, { name: "Visitor", message: "Do you open on Sundays?" }, flaky.DB);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true });
    expect(flaky.sent[0]!.sql).toMatch(/^select .* from "forms" where \("forms"."owner_email" = \? and "forms"."kind" = \?\)$/);
    expect(flaky.sent[1]!.sql).toBe(flaky.sent[0]!.sql);
    expect(await db().select().from(submissions).where(eq(submissions.formId, form.id)).all()).toHaveLength(1);
    expect(warned("D1 query succeeded on a retry")).toEqual([expect.objectContaining({ attempts: 2, reason: OVERLOADED })]);
  });

  it("stores a sign-up to a list when its first query fails once", async () => {
    mockFetch();
    const list = await createForm({ name: "Waitlist", kind: "list" });
    const flaky = flakyD1();
    flaky.failNext(d1Error(OVERLOADED));
    const response = await post(`/l/${list.id}`, { email: "fan@people.dev" }, flaky.DB);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, position: 1 });
    expect(await db().select().from(subscribers).where(eq(subscribers.listId, list.id)).all()).toHaveLength(1);
  });

  it("answers 500 as before when every try fails, and the recorder alerts without retrying", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const http = mockFetch();
    const flaky = flakyD1();
    flaky.failAlways(d1Error(OVERLOADED));
    const response = await post(`/f/${newFormId()}`, { message: "hello" }, flaky.DB);
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "internal_error" } });
    expect(flaky.sent.filter((s) => s.sql === "batch of 5")).toHaveLength(3);
    // The recorder's first query, its daily cap, was sent once.
    expect(flaky.sent.filter((s) => s.values[0] === "error_events")).toHaveLength(1);
    await waitFor(async () => http.to("alerts.example.com").length > 0);
    const unsaved = http.to("alerts.example.com").map((r) => r.body as { embeds: { title: string; fields: { name: string; value: string }[] }[] });
    expect(unsaved).toHaveLength(1);
    expect(unsaved[0]!.embeds[0]!.title).toContain("couldn't be saved");
    expect(unsaved[0]!.embeds[0]!.fields.find((f) => f.name === "Not saved because")?.value).toContain("Requests queued for too long");
  });
});
