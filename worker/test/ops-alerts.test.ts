import { env } from "cloudflare:workers";
import { eq, inArray } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { handleScheduled, HOURLY_CRON, RETRY_CRON } from "../src/cron";
import worker from "../src/index";
import { errorGroups, submissions, usageDaily, userSettings } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { encryptSecret } from "../src/lib/secrets";
import { dayKey } from "../src/lib/time";
import { alertGivenUp, givenUpReason, GIVEN_UP_SCOPE } from "../src/ops/given-up";
import { aiSpamScore } from "../src/pipeline/ai-spam";
import { deliverSubmission } from "../src/pipeline/deliver";
import { sendDueDigests } from "../src/pipeline/digest";
import { addAddress, addChannel, addEmailChannel, createForm, createUser, db, getSubmission, mockFetch, waitFor, type CapturedRequest } from "./helpers";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
/** 14:00 UTC, away from the cleanup, reports and digest hours. */
const NOW = Date.UTC(2026, 11, 27, 14);
const LAST_TRY = getLimits(env).maxDeliveryAttempts - 1;
const VISITOR = "visitor.private@customer.dev";

const refuse = (status: number, name: string) => (req: CapturedRequest) =>
  new URL(req.url).hostname === "api.resend.com" ? Response.json({ name, message: `Refused for ${VISITOR}` }, { status }) : undefined;
const alerts = (http: ReturnType<typeof mockFetch>, title: RegExp) =>
  http.to("alerts.example.com").map((r) => r.body.embeds[0] as { title: string; description: string; fields: { name: string; value: string }[] }).filter((e) => title.test(e.title));
const counted = async (day = dayKey(NOW)) =>
  Object.fromEntries((await db().select().from(usageDaily).where(eq(usageDaily.scope, GIVEN_UP_SCOPE)).all()).filter((r) => r.day === day).map((r) => [r.scopeId, r.emails]));

/** A message to a form with a confirmed owner address, already tried `attempts` times. */
async function message(attempts: number, opts: { status?: "failed" | "digest" } = {}) {
  const owner = await createUser();
  const form = await createForm({ userId: owner.id });
  const address = await addAddress(owner.id, `${owner.id}@inbox.dev`);
  const channel = await addEmailChannel(form.id, address.id);
  const id = newId();
  const deliveries = attempts ? [{ channelId: channel.id, status: opts.status ?? ("failed" as const), attempts, at: NOW }] : [];
  const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
  await db()
    .insert(submissions)
    .values({ id, formId: form.id, data: { email: VISITOR, message: "a private message" }, meta, status: "ok", deliveries, createdAt: NOW, ...(opts.status === "digest" && { digestAt: NOW }) });
  return { id, owner, form, address };
}

beforeEach(async () => {
  await db().delete(usageDaily);
  await db().delete(errorGroups);
  await db().update(submissions).set({ retryAt: null, digestAt: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("notifications given up on", () => {
  it("says which errors are the operator's, without Resend's own words", () => {
    expect(givenUpReason("429 monthly_quota_exceeded: You have…", true)).toBe("Resend: 429 monthly_quota_exceeded");
    expect(givenUpReason(`422 validation_error: Invalid ${VISITOR}`, true)).toBe("Resend: 422 validation_error");
    expect(givenUpReason("network: TimeoutError", true)).toBe("No answer from Resend");
    expect(givenUpReason("internal: Error: x", false)).toBe("Error in sendm8");
    for (const [error, ownSender] of [
      ["429 rate_limit_exceeded: x", false],
      ["500 oops", false],
      ["network error", false],
      ["suppressed: this address bounced or complained before", true],
      ["recipient_removed", true],
      ["recipient_unverified", true],
      [undefined, true],
    ] as const)
      expect(givenUpReason(error, ownSender), String(error)).toBeNull();
  });

  it("counts a message at its last retry, not before, and once", async () => {
    mockFetch(refuse(429, "monthly_quota_exceeded"));
    const early = await message(LAST_TRY - 1);
    await deliverSubmission(env, early.id, NOW);
    expect((await getSubmission(early.id))?.deliveries[0]).toMatchObject({ status: "failed" });
    expect(await counted()).toEqual({});

    const last = await message(LAST_TRY);
    await deliverSubmission(env, last.id, NOW);
    expect((await getSubmission(last.id))?.deliveries[0]).toMatchObject({ status: "skipped" });
    // Delivered again (another channel's retry): the one given up on is left alone.
    await deliverSubmission(env, last.id, NOW);
    expect(await counted()).toEqual({ "Resend: 429 monthly_quota_exceeded": 1 });
  });

  it("groups them into one alert, again only at ten times more, with nobody's address or message in it", async () => {
    const http = mockFetch(refuse(422, "validation_error"));
    for (let i = 0; i < 3; i++) await deliverSubmission(env, (await message(0)).id, NOW);
    expect(await alertGivenUp(env, NOW)).toBe(1);
    // Hour after hour, nothing new to say.
    expect(await alertGivenUp(env, NOW + HOUR)).toBe(0);
    await deliverSubmission(env, (await message(0)).id, NOW + HOUR);
    expect(await alertGivenUp(env, NOW + 2 * HOUR)).toBe(0);
    // Nor the next day, about yesterday.
    expect(await alertGivenUp(env, NOW + 12 * HOUR)).toBe(0);
    const [alert, ...others] = alerts(http, /given up on/);
    expect(others).toEqual([]);
    expect(alert).toMatchObject({ title: expect.stringContaining("3 notifications given up on, 2026-12-27"), fields: [{ name: "Resend: 422 validation_error", value: "3" }] });
    expect(JSON.stringify(alert)).not.toMatch(/private|@/);

    await db().update(usageDaily).set({ emails: 12 }).where(eq(usageDaily.scope, GIVEN_UP_SCOPE));
    expect(await alertGivenUp(env, NOW + 3 * HOUR)).toBe(1);
    expect(await alertGivenUp(env, NOW + 4 * HOUR)).toBe(0);
  });

  it("still reports what came after the day's last check", async () => {
    const http = mockFetch(refuse(422, "validation_error"));
    await deliverSubmission(env, (await message(0)).id, NOW + 9.5 * HOUR);
    expect(await alertGivenUp(env, NOW + 10 * HOUR)).toBe(1);
    expect(alerts(http, /1 notification given up on, 2026-12-27/)).toHaveLength(1);
  });

  it("counts a digest Resend refuses for good", async () => {
    mockFetch(refuse(422, "validation_error"));
    const { id } = await message(1, { status: "digest" });
    await sendDueDigests(env, NOW);
    expect((await getSubmission(id))?.deliveries[0]).toMatchObject({ status: "skipped" });
    expect(await counted()).toEqual({ "Resend: 422 validation_error": 1 });
  });

  it("leaves out an owner's own broken webhook and their own Resend key", async () => {
    mockFetch((req) => refuse(422, "validation_error")(req) ?? (new URL(req.url).hostname === "hooks.customer.dev" ? new Response("gone", { status: 410 }) : undefined));
    const own = await message(0);
    await db().insert(userSettings).values({ userId: own.owner.id, resendKeyEnc: await encryptSecret(env, "re_theirs_12345678"), resendFrom: "hi@theirs.dev" });
    await deliverSubmission(env, own.id, NOW);
    expect((await getSubmission(own.id))?.deliveries[0]).toMatchObject({ status: "skipped" });

    const form = await createForm();
    await addChannel(form.id, "webhook", { url: "https://hooks.customer.dev/in", secret: "x" });
    const id = newId();
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    await db().insert(submissions).values({ id, formId: form.id, data: { a: "b" }, meta, status: "ok", createdAt: NOW });
    await deliverSubmission(env, id, NOW);
    expect((await getSubmission(id))?.deliveries[0]).toMatchObject({ status: "skipped", error: expect.stringContaining("410") });
    expect(await counted()).toEqual({});
  });
});

describe("AI spam checks running out", () => {
  it("warns at 80% and when they're used up, once each a day", async () => {
    const http = mockFetch();
    const ai = { ...env, LIMITS_JSON: '{"aiSpamChecksPerDay": 10}', AI: { run: async () => ({ response: "1" }) } } as unknown as Env;
    const check = (now: number) => aiSpamScore(ai, { data: { message: "a private message" } }, now);
    for (let i = 0; i < 7; i++) await check(NOW);
    await new Promise((r) => setTimeout(r, 50));
    expect(alerts(http, /AI spam checks/)).toEqual([]);
    for (let i = 0; i < 6; i++) await check(NOW);
    await waitFor(async () => alerts(http, /AI spam checks/).length === 2);
    await new Promise((r) => setTimeout(r, 50));
    const sent = alerts(http, /AI spam checks/);
    expect(sent.map((a) => a.title.replace(/^\S+ /, "")).sort()).toEqual(["80% of today's AI spam checks are used", "AI spam checks used up for today"]);
    expect(JSON.stringify(sent)).not.toContain("private");
  });
});

describe("a scheduled step that fails", () => {
  /** An env whose DB fails every query `matches` picks, alone or in a batch. */
  function failing(matches: RegExp): Env {
    const bad = new WeakSet<object>();
    const mark = (s: D1PreparedStatement, sqlText: string): D1PreparedStatement => {
      if (!matches.test(sqlText)) return s;
      const boom = () => Promise.reject(new Error("D1_ERROR: this step's query failed"));
      const broken = { bind: () => broken, first: boom, run: boom, all: boom, raw: boom } as unknown as D1PreparedStatement;
      bad.add(broken);
      return broken;
    };
    const DB = new Proxy(env.DB, {
      get(target, prop) {
        if (prop === "prepare") return (q: string) => mark(target.prepare(q), q);
        if (prop === "batch") return async (list: D1PreparedStatement[]) => (list.some((s) => bad.has(s)) ? Promise.reject(new Error("D1_ERROR: this step's query failed")) : target.batch(list));
        const value = Reflect.get(target, prop);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return { ...env, DB } as Env;
  }
  const run = (cron: string, e: Env, at = NOW) => handleScheduled({ cron, scheduledTime: at, noRetry() {} } as ScheduledController, e);
  const steps = async () => (await db().select().from(errorGroups).all()).map((e) => e.context?.step);

  it("records the usage check's failure, and the digests still go", async () => {
    const http = mockFetch();
    const { address, id } = await message(1, { status: "digest" });
    // Only the usage check reads the storage total.
    await run(HOURLY_CRON, failing(/from "storage_usage"/i));
    expect(http.emails().map((e) => e.to[0])).toEqual([address.email]);
    expect((await getSubmission(id))?.deliveries[0]).toMatchObject({ status: "sent" });
    expect(await steps()).toEqual(["usage check"]);
    // One alert, from the error tracker.
    expect(alerts(http, /New worker error/)).toHaveLength(1);
  });

  it("goes on past any other step, the cleanup's parts included", async () => {
    mockFetch();
    const { form } = await message(0);
    const old = newId();
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    await db().insert(submissions).values({ id: old, formId: form.id, data: {}, meta, status: "spam", createdAt: NOW - 90 * DAY });
    const roomy = { ...failing(/digest_at" <=|delete from "verification"/i), LIMITS_JSON: '{"queriesPerInvocation": 200}' } as Env;
    await run(HOURLY_CRON, roomy, Date.UTC(2026, 11, 27, 3));
    expect(await getSubmission(old)).toBeUndefined();
    const contexts = (await db().select().from(errorGroups).all()).map((e) => e.context?.step);
    expect(contexts.sort()).toEqual(["cleanup: sign-in codes", "digests"]);
  });

  it("sends missed confirmations when the retries before them fail", async () => {
    mockFetch();
    await run(RETRY_CRON, failing(/update "submissions" set "retry_at"/i));
    expect(await steps()).toEqual(["delivery retries"]);
  });

  it("ends the run as failed for Cloudflare, once the other steps have run, and records it once", async () => {
    const http = mockFetch();
    const { address } = await message(1, { status: "digest" });
    const controller = { cron: HOURLY_CRON, scheduledTime: NOW, noRetry() {} } as ScheduledController;
    await expect(worker.scheduled(controller, failing(/from "storage_usage"/i))).rejects.toThrow("this step's query failed");
    expect(http.emails().map((e) => e.to[0])).toEqual([address.email]);
    const groups = await db().select().from(errorGroups).all();
    expect(groups.map((e) => [e.context?.step, e.context?.cron, e.count])).toEqual([["usage check", HOURLY_CRON, 1]]);
    await worker.scheduled(controller, env);
  });
});
