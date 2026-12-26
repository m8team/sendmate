import type { SubmissionStatus } from "@sendm8/shared";
import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, isNull } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleScheduled, RETRY_CRON } from "../src/cron";
import worker from "../src/index";
import { emailAddresses, forms, submissions, subscribers, usageDaily } from "../src/db/schema";
import { suppress } from "../src/email/suppression";
import { newId } from "../src/lib/ids";
import { withQueryBudget } from "../src/lib/query-budget";
import { dayKey } from "../src/lib/time";
import { DECLINED_REASON, REMIND_WITHIN_MS, sendMissedConfirmations, SWEEP_SCOPE } from "../src/pipeline/zero-signup";
import { createForm, createUser, db, mockFetch, postJson, randomIp, waitFor } from "./helpers";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A fixed clock, at 10:15 UTC: neither the sweep's wide minute nor near midnight. */
const NOW = Date.UTC(2026, 11, 20, 10, 15);

let counter = 0;
const uniqueEmail = (domain = "sweep.dev") => `owner${counter++}@${domain}`;

const SCRIPT_META = { ipHash: null, country: null, userAgent: "node", referrer: null, special: {}, spamReasons: [] };

/**
 * A no-account endpoint as a request that hung up right after its write leaves it: waiting, its owner address
 * on record with no link ever sent, and (for a form) its messages.
 */
async function strandedForm(opts: { age?: number; statuses?: SubmissionStatus[]; email?: string; inbox?: string; referrer?: string | null } = {}) {
  const email = opts.email ?? uniqueEmail();
  const createdAt = NOW - (opts.age ?? 5 * MINUTE);
  const form = await createForm({ userId: null, ownerEmail: email, ownerInbox: opts.inbox ?? email, status: "pending_confirmation", createdAt, name: `Form for ${email}` });
  await db().insert(emailAddresses).values({ id: newId(), userId: null, email, createdAt });
  for (const status of opts.statuses ?? ["ok"]) {
    const meta = { ...SCRIPT_META, referrer: opts.referrer ?? null };
    await db().insert(submissions).values({ id: newId(), formId: form.id, data: { message: "A real question about your opening hours." }, meta, status, createdAt });
  }
  return { form, email };
}

async function strandedList(opts: { age?: number; signUps?: number } = {}) {
  const email = uniqueEmail();
  const createdAt = NOW - (opts.age ?? 5 * MINUTE);
  const signUps = opts.signUps ?? 1;
  const list = await createForm({ userId: null, ownerEmail: email, ownerInbox: email, status: "pending_confirmation", createdAt, kind: "list", subscriberCount: signUps, name: `List for ${email}` });
  await db().insert(emailAddresses).values({ id: newId(), userId: null, email, createdAt });
  for (let i = 1; i <= signUps; i++) {
    await db()
      .insert(subscribers)
      .values({ id: newId(), listId: list.id, email: `fan${i}@people.dev`, inbox: `fan${i}@people.dev`, position: i, source: "https://launch.example.net/", createdAt });
  }
  return { list, email };
}

const address = (email: string) =>
  db()
    .select()
    .from(emailAddresses)
    .where(and(eq(emailAddresses.email, email), isNull(emailAddresses.userId)))
    .get();
const tries = async (formId: string, now = NOW) =>
  (await db().select().from(usageDaily).where(and(eq(usageDaily.scope, SWEEP_SCOPE), eq(usageDaily.scopeId, formId), eq(usageDaily.day, dayKey(now)))).get())?.emails ?? 0;
const mailTo = (http: ReturnType<typeof mockFetch>, email: string) => http.emails().filter((e) => (e as { to: string[] }).to[0] === email) as { to: string[]; subject: string; text: string }[];

beforeEach(async () => {
  // Each test starts with no endpoints and fresh counts, so the sweep's per-run ceiling only meets its own.
  await db().delete(forms).where(isNull(forms.userId));
  await db().delete(usageDaily);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("first confirmations a request didn't send", () => {
  it("sends the confirmation for a form left with a message and no link, worded from that message", async () => {
    const http = mockFetch();
    const { form, email } = await strandedForm({ referrer: "https://bakery-bristol.co.uk/contact" });
    expect(await sendMissedConfirmations(env, NOW)).toBe(1);

    const [mail] = mailTo(http, email);
    expect(mail).toBeDefined();
    expect(mail!.subject).toContain("bakery-bristol.co.uk");
    expect(mail!.text).toContain(`/f/${form.id}`);
    const row = await address(email);
    expect(row?.tokenSentAt).toBe(NOW);
    expect(row?.tokenHash).toBeTruthy();
    // Only the owner address: nobody else was written to.
    expect(http.emails()).toHaveLength(1);
  });

  it("sends a list's confirmation, in a list's words, once someone has signed up", async () => {
    const http = mockFetch();
    const { list, email } = await strandedList();
    const empty = await strandedList({ signUps: 0 });
    expect(await sendMissedConfirmations(env, NOW)).toBe(1);
    const [mail] = mailTo(http, email);
    expect(mail?.text).toContain(`/l/${list.id}`);
    expect(mailTo(http, empty.email)).toHaveLength(0);
    expect((await address(empty.email))?.tokenSentAt).toBeNull();
  });

  it("leaves alone a form whose messages were all held, binned as spam or never passed the challenge", async () => {
    const http = mockFetch();
    const held = await strandedForm({ statuses: ["held"] });
    const spam = await strandedForm({ statuses: ["spam"] });
    const challenged = await strandedForm({ statuses: ["pending_challenge"] });
    const none = await strandedForm({ statuses: [] });
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    for (const { email } of [held, spam, challenged, none]) {
      expect(mailTo(http, email), email).toHaveLength(0);
      expect((await address(email))?.tokenSentAt).toBeNull();
    }
    // A held message beside a real one doesn't stop it.
    const mixed = await strandedForm({ statuses: ["held", "ok"] });
    expect(await sendMissedConfirmations(env, NOW)).toBe(1);
    expect(mailTo(http, mixed.email)).toHaveLength(1);
  });

  it("leaves the first two minutes to the request itself", async () => {
    const http = mockFetch();
    const { email } = await strandedForm({ age: MINUTE });
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    expect(mailTo(http, email)).toHaveLength(0);
    expect(await sendMissedConfirmations(env, NOW + 2 * MINUTE)).toBe(1);
    expect(mailTo(http, email)).toHaveLength(1);
  });

  it("looks back an hour each minute, and a month when asked, but no further", async () => {
    const http = mockFetch();
    const yesterday = await strandedForm({ age: DAY });
    const lastMonth = await strandedForm({ age: 29 * DAY });
    const tooOld = await strandedForm({ age: 31 * DAY });
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    expect(await sendMissedConfirmations(env, NOW, REMIND_WITHIN_MS)).toBe(2);
    expect(mailTo(http, yesterday.email)).toHaveLength(1);
    expect(mailTo(http, lastMonth.email)).toHaveLength(1);
    expect(mailTo(http, tooOld.email)).toHaveLength(0);
  });

  it("leaves forms that already had a link, are confirmed or are in an account", async () => {
    const http = mockFetch();
    const sent = await strandedForm();
    await db().update(emailAddresses).set({ tokenHash: "earlier", tokenSentAt: NOW - 3 * MINUTE }).where(eq(emailAddresses.email, sent.email));
    const active = await strandedForm();
    await db().update(forms).set({ status: "active" }).where(eq(forms.id, active.form.id));
    const claimed = await strandedForm();
    await db().update(forms).set({ userId: (await createUser()).id }).where(eq(forms.id, claimed.form.id));
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    expect(http.emails()).toHaveLength(0);
  });

  it("asks nothing of an inbox with more endpoints waiting than it may have, as the Dec 2026 bombing left them", async () => {
    const http = mockFetch();
    // Four aliases of one inbox, opened before the per-inbox limit (3) existed.
    const inbox = uniqueEmail("bombed.dev");
    const [local, domain] = inbox.split("@");
    for (let i = 0; i < 4; i++) await strandedForm({ email: `${local}+${i}@${domain}`, inbox });
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    expect(http.emails()).toHaveLength(0);
  });

  it("sends at most three a run, oldest first", async () => {
    mockFetch();
    const made = [];
    for (let i = 0; i < 4; i++) made.push(await strandedForm({ age: (10 - i) * MINUTE }));
    expect(await sendMissedConfirmations(env, NOW)).toBe(3);
    expect((await address(made[3]!.email))?.tokenSentAt).toBeNull();
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(1);
    expect((await address(made[3]!.email))?.tokenSentAt).toBe(NOW + MINUTE);
  });

  it("costs one query when there's nothing to send", async () => {
    mockFetch();
    await strandedForm({ statuses: ["held"] });
    const budget = withQueryBudget(env, 50);
    expect(await sendMissedConfirmations(env, NOW, undefined, budget)).toBe(0);
    expect(budget.used()).toBe(1);
  });
});

describe("the sweep never sends twice", () => {
  it("sends nothing more on the next run", async () => {
    const http = mockFetch();
    const { email } = await strandedForm();
    expect(await sendMissedConfirmations(env, NOW)).toBe(1);
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(0);
    expect(await sendMissedConfirmations(env, NOW + DAY, REMIND_WITHIN_MS)).toBe(0);
    expect(mailTo(http, email)).toHaveLength(1);
  });

  it("sends nothing when the request's own confirmation went", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    expect((await postJson(email, { name: "Visitor", message: "A real question about your opening hours." })).status).toBe(200);
    await waitFor(async () => mailTo(http, email).length > 0);
    expect(await sendMissedConfirmations(env, Date.now() + 3 * MINUTE)).toBe(0);
    expect(mailTo(http, email)).toHaveLength(1);
  });

  it("sends one when it runs at the same moment as the request's own", async () => {
    const http = mockFetch();
    const { email } = await strandedForm();
    const [a, b] = await Promise.all([sendMissedConfirmations(env, NOW), sendMissedConfirmations(env, NOW)]);
    expect(a + b).toBe(1);
    expect(mailTo(http, email)).toHaveLength(1);
  });
});

describe("the sweep tries each endpoint once a day", () => {
  it("doesn't try a suppressed address again until tomorrow, and never sends to it", async () => {
    const http = mockFetch();
    const { form, email } = await strandedForm();
    await suppress(db(), email, "bounce", null, NOW - DAY);
    const budget = withQueryBudget(env, 50);
    expect(await sendMissedConfirmations(env, NOW, undefined, budget)).toBe(0);
    expect(await tries(form.id)).toBe(1);

    // The rest of the day: the one query that finds nothing.
    for (let i = 1; i <= 3; i++) {
      const later = withQueryBudget(env, 50);
      expect(await sendMissedConfirmations(env, NOW + i * MINUTE, undefined, later)).toBe(0);
      expect(later.used()).toBe(1);
    }
    expect(await tries(form.id)).toBe(1);

    // The next day it's tried once more, and still nothing goes.
    expect(await sendMissedConfirmations(env, NOW + DAY, REMIND_WITHIN_MS)).toBe(0);
    expect(await tries(form.id, NOW + DAY)).toBe(1);
    expect(mailTo(http, email)).toHaveLength(0);
  });

  it("tries again the next day when today's email budget was used up, and sends then", async () => {
    const http = mockFetch();
    const { form, email } = await strandedForm();
    const spent = { ...env, LIMITS_JSON: JSON.stringify({ systemEmailsPerDay: 0 }) } as Env;
    expect(await sendMissedConfirmations(spent, NOW)).toBe(0);
    expect(await tries(form.id)).toBe(1);
    // The reservation was put back: no link went, so none is recorded as sent.
    expect((await address(email))?.tokenSentAt).toBeNull();
    expect(await sendMissedConfirmations(spent, NOW + MINUTE)).toBe(0);
    expect(await tries(form.id)).toBe(1);

    expect(await sendMissedConfirmations(env, NOW + DAY, REMIND_WITHIN_MS)).toBe(1);
    expect(mailTo(http, email)).toHaveLength(1);
  });

  it("doesn't email an inbox whose owner said \"Not me\" on another alias", async () => {
    const http = mockFetch();
    const inbox = uniqueEmail("declined.dev");
    const [local, domain] = inbox.split("@");
    await createForm({ userId: null, ownerEmail: inbox, ownerInbox: inbox, status: "disabled", flaggedReason: DECLINED_REASON, createdAt: NOW - DAY });
    const { form, email } = await strandedForm({ email: `${local}+shop@${domain}`, inbox });
    expect(await sendMissedConfirmations(env, NOW)).toBe(0);
    expect(await tries(form.id)).toBe(1);
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(0);
    expect(mailTo(http, email)).toHaveLength(0);
  });
});

describe("the minute job", () => {
  const run = (now: number) => handleScheduled({ cron: RETRY_CRON, scheduledTime: now, noRetry() {} } as ScheduledController, env);

  it("sends a recent one every minute and an older one at half past", async () => {
    const http = mockFetch();
    const recent = await strandedForm();
    const older = await strandedForm({ age: 3 * DAY });
    await run(NOW);
    expect(mailTo(http, recent.email)).toHaveLength(1);
    expect(mailTo(http, older.email)).toHaveLength(0);
    await run(Date.UTC(2026, 11, 20, 10, 30));
    expect(mailTo(http, older.email)).toHaveLength(1);
  });
});

describe("a request that hangs up during its write", () => {
  /**
   * An env whose `nth` batch (the write that stores the message or sign-up, after the request's reads and, for
   * a new form, the count of others with its text) waits until `release()`, so the test can look at the
   * request while the write is under way.
   */
  function heldWrite(fail = false, nth = 2) {
    let batches = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const DB = new Proxy(env.DB, {
      get(target, prop) {
        if (prop === "batch") {
          return async (statements: D1PreparedStatement[]) => {
            if (++batches === nth) {
              await gate;
              if (fail) throw new Error("D1_ERROR: the write failed");
            }
            return target.batch(statements);
          };
        }
        const value = Reflect.get(target, prop);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return { env: { ...env, DB } as Env, writing: () => batches >= nth, release };
  }

  async function post(path: string, body: unknown, opts: { fail?: boolean } = {}) {
    const held = heldWrite(opts.fail, path.startsWith("/f/") ? 3 : 2);
    const ctx = createExecutionContext();
    const handed = vi.spyOn(ctx, "waitUntil");
    const response = worker.fetch(
      new Request(`https://sendm8.test${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), "user-agent": "node" },
        body: JSON.stringify(body),
      }),
      held.env,
      ctx,
    );
    await waitFor(async () => held.writing());
    // Handed over while the write is still under way: if the client hung up now, the work given to waitUntil
    // is what would still run.
    const before = handed.mock.calls.map(([promise]) => promise);
    held.release();
    return { handed: before, response: await response };
  }

  it("has already handed a form's dispatch to waitUntil, which sends the first confirmation", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const { handed } = await post(`/f/${email}`, { name: "Visitor", message: "A real question about your opening hours." });
    expect(handed).toHaveLength(1);
    await handed[0];
    expect(mailTo(http, email)).toHaveLength(1);
  });

  it("has already handed a new list's confirmation to waitUntil", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const { handed } = await post(`/l/${email}`, { email: "fan@people.dev" });
    expect(handed).toHaveLength(1);
    await handed[0];
    expect(mailTo(http, email)).toHaveLength(1);
    expect(mailTo(http, email)[0]!.text).toContain("/l/");
  });

  it("dispatches nothing when the write fails", async () => {
    const http = mockFetch();
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const kind of ["f", "l"]) {
      const email = uniqueEmail();
      const body = kind === "f" ? { name: "Visitor", message: "A real question about your opening hours." } : { email: "fan@people.dev" };
      const { handed, response } = await post(`/${kind}/${email}`, body, { fail: true });
      expect(response.status).toBe(500);
      // The dispatch handed over first, and the error report.
      await Promise.all(handed);
      expect(mailTo(http, email)).toHaveLength(0);
    }
  });
});
