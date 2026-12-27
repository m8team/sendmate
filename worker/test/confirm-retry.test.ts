import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, isNull } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emailAddresses, errorGroups, forms, submissions, subscribers, usageDaily } from "../src/db/schema";
import { claimConfirmationEmail } from "../src/email/budget";
import { getLimits } from "../src/config";
import { sha256Hex } from "../src/lib/crypto";
import { newId } from "../src/lib/ids";
import { dayKey } from "../src/lib/time";
import { MAX_REFUSALS, pendingConfirmationNote, REFUSED_SCOPE, REMIND_WITHIN_MS, resendConfirmation, sendConfirmationReminders, sendMissedConfirmations, sendOwnerConfirmation } from "../src/pipeline/zero-signup";
import { createForm, db, mockFetch, postJson, waitFor } from "./helpers";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** 10:15 UTC, so the next clock hour is 45 minutes away. */
const NOW = Date.UTC(2026, 11, 20, 10, 15);
const META = { ipHash: null, country: null, userAgent: "Mozilla/5.0 Chrome/140", referrer: "https://bakery-bristol.co.uk/contact", special: {}, spamReasons: [] };

let counter = 0;

/** An endpoint whose owner is owed a confirmation; `sentAt` is when an earlier link went. */
async function endpoint(opts: { kind?: "form" | "list"; sentAt?: number; age?: number; stored?: boolean } = {}) {
  const email = `owner${counter++}@retry.dev`;
  const createdAt = NOW - (opts.age ?? 5 * MINUTE);
  const form = await createForm({ userId: null, ownerEmail: email, ownerInbox: email, status: "pending_confirmation", createdAt, kind: opts.kind ?? "form", subscriberCount: opts.kind === "list" ? 1 : 0, settings: {} });
  const earlier = opts.sentAt === undefined ? null : await sha256Hex(`earlier-${email}`);
  await db().insert(emailAddresses).values({ id: newId(), userId: null, email, tokenHash: earlier, tokenSentAt: opts.sentAt ?? null, createdAt });
  if (opts.kind === "list") await db().insert(subscribers).values({ id: newId(), listId: form.id, email: "fan@people.dev", inbox: "fan@people.dev", position: 1, source: META.referrer, createdAt });
  else if (opts.stored !== false) await db().insert(submissions).values({ id: newId(), formId: form.id, data: { message: "Are you open on Sunday?" }, meta: META, status: "ok", createdAt });
  return { form, email, earlier };
}

const address = (email: string) => db().select().from(emailAddresses).where(and(eq(emailAddresses.email, email), isNull(emailAddresses.userId))).get();
const used = async (scope: string, id: string, now = NOW) => (await db().select().from(usageDaily).where(and(eq(usageDaily.scope, scope), eq(usageDaily.scopeId, id), eq(usageDaily.day, dayKey(now)))).get())?.emails ?? 0;
const refusals = async (id: string) => (await db().select().from(usageDaily).where(and(eq(usageDaily.scope, REFUSED_SCOPE), eq(usageDaily.scopeId, id))).get())?.emails ?? 0;
const errors = () => db().select().from(errorGroups).all();
const refuse = (status: number, name = "application_error") => () => Response.json({ name, message: "x" }, { status });

/** Resend answering as `answer` says until it's set to null, when it takes everything. */
function resend(answer: (() => Response) | null) {
  const state = { answer };
  const http = mockFetch((r) => (r.url === "https://api.resend.com/emails" ? state.answer?.() : undefined));
  const calls = () => http.requests.filter((r) => r.url === "https://api.resend.com/emails");
  return { state, http, calls };
}
const linkIn = (body: { text: string }) => body.text.match(/\/confirm\/([\w-]+)/)![1]!;

beforeEach(async () => {
  await db().delete(forms).where(isNull(forms.userId));
  await db().delete(usageDaily);
  await db().delete(errorGroups);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("a confirmation Resend refuses in passing", () => {
  for (const kind of ["form", "list"] as const) {
    for (const status of [429, 503]) {
      it(`goes out from the sweep a minute after a ${status} (${kind})`, async () => {
        const { state, calls } = resend(refuse(status));
        const { form, email } = await endpoint({ kind });
        expect(await sendOwnerConfirmation(env, form, null, NOW)).toBe(false);
        expect(await address(email)).toMatchObject({ tokenHash: null, tokenSentAt: null });
        // Nothing went, so nothing is taken from the day's allowances.
        expect(await used("confirm_inbox", email)).toBe(0);
        expect(await used("system_email", "all")).toBe(0);

        state.answer = null;
        expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(1);
        expect(calls()).toHaveLength(2);
        // The link in the email that went is the one on record.
        expect(await sha256Hex(linkIn(calls()[1]!.body))).toBe((await address(email))!.tokenHash);
        expect(await used("confirm_inbox", email)).toBe(1);
        expect(await used("system_email", "all")).toBe(1);
        // Settled: no more tries, now or once the cooldown is over.
        for (const later of [2 * MINUTE, HOUR, 25 * HOUR]) expect(await sendMissedConfirmations(env, NOW + later, REMIND_WITHIN_MS)).toBe(0);
        expect(calls()).toHaveLength(2);
        expect(await errors()).toHaveLength(0);
      });
    }
  }

  it("goes out after a real first post was refused", async () => {
    const { state, calls } = resend(refuse(429, "rate_limit_exceeded"));
    const email = `real${counter++}@retry.dev`;
    expect((await postJson(email, { message: "Are you open on Sunday?" })).status).toBe(200);
    const form = (await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!;
    await waitFor(async () => (await refusals(form.id)) === 1);
    state.answer = null;
    expect(await sendMissedConfirmations(env, Date.now())).toBe(1);
    expect(calls()).toHaveLength(2);
  });

  it("goes out for a form a test post opened, which holds no message, and for one opened long ago", async () => {
    const { state } = resend(refuse(500));
    const test = await endpoint({ stored: false });
    const old = await endpoint({ age: 40 * DAY });
    await sendOwnerConfirmation(env, test.form, null, NOW);
    await sendOwnerConfirmation(env, old.form, null, NOW);
    state.answer = null;
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(2);
  });

  it("asks Resend at most hourly, then daily, then gives up and tells the operator once", async () => {
    const { calls, http } = resend(refuse(503));
    const { form, email } = await endpoint();
    await sendOwnerConfirmation(env, form, null, NOW);
    const at: number[] = [0];
    for (let t = 5 * MINUTE; t < 10 * DAY; t += 5 * MINUTE) {
      const before = calls().length;
      await sendMissedConfirmations(env, NOW + t);
      if (calls().length > before) at.push(t);
      expect(calls().length - before).toBeLessThanOrEqual(1);
    }
    expect(calls()).toHaveLength(MAX_REFUSALS);
    expect(at.filter((t) => t < DAY / 2).length).toBeGreaterThanOrEqual(12);
    expect(at.at(-1)!).toBeGreaterThan(4 * DAY);
    expect(at.at(-1)!).toBeLessThan(6 * DAY);

    const [error, ...others] = await errors();
    expect(others).toHaveLength(0);
    expect(error).toMatchObject({ count: 1, message: expect.stringContaining("given up: 503") });
    const alerts = http.to("alerts.example.com");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]!.rawBody).not.toContain(email.split("@")[0]);
    expect(await used("confirm_inbox", email)).toBe(0);
  }, 60_000);

  it("isn't asked for again by every post while Resend is down, and the note says it's still to come", async () => {
    const { state, calls } = resend(refuse(503));
    const { form } = await endpoint();
    await sendOwnerConfirmation(env, form, null, NOW);
    for (let i = 1; i <= 5; i++) expect(await sendOwnerConfirmation(env, form, null, NOW + i * 1000)).toBe(false);
    expect(calls()).toHaveLength(1);
    const note = await pendingConfirmationNote(env, form, NOW + 6000);
    expect(note).toMatchObject({ message: expect.stringContaining("hasn't gone yet"), link: null });
    expect(note!.message).not.toContain("we're emailing");
    state.answer = null;
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(1);
    expect(await pendingConfirmationNote(env, form, NOW + 2 * MINUTE)).toMatchObject({ message: expect.stringContaining("link we emailed"), link: "sent" });
  });

  it("goes once when two runs overlap", async () => {
    const { state, calls } = resend(refuse(429));
    const { form } = await endpoint();
    await sendOwnerConfirmation(env, form, null, NOW);
    state.answer = null;
    const [a, b] = await Promise.all([sendMissedConfirmations(env, NOW + MINUTE), sendMissedConfirmations(env, NOW + MINUTE)]);
    expect(a + b).toBe(1);
    expect(calls()).toHaveLength(2);
  });

  it("covers a form and a list of one address with one email", async () => {
    const { state, calls } = resend(refuse(429));
    const { form, email } = await endpoint();
    const list = await createForm({ userId: null, ownerEmail: email, ownerInbox: email, status: "pending_confirmation", createdAt: NOW, kind: "list", subscriberCount: 1, settings: {} });
    await sendOwnerConfirmation(env, form, null, NOW);
    await sendOwnerConfirmation(env, list, null, NOW);
    state.answer = null;
    let sent = 0;
    for (const t of [MINUTE, 2 * MINUTE, HOUR, 25 * HOUR]) sent += await sendMissedConfirmations(env, NOW + t);
    expect(sent).toBe(1);
    expect(calls()).toHaveLength(3);
  });
});

describe("what a refused confirmation leaves as it was", () => {
  it("puts an earlier link and its time back, and still sends the new one by itself", async () => {
    const { state } = resend(refuse(503));
    const sentAt = NOW - 2 * DAY;
    const { form, email, earlier } = await endpoint({ sentAt, age: 2 * DAY });
    expect(await resendConfirmation(env, form, NOW)).toBe(false);
    expect(await address(email)).toMatchObject({ tokenHash: earlier, tokenSentAt: sentAt });
    state.answer = null;
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(1);
    expect((await address(email))!.tokenSentAt).toBe(NOW + MINUTE);
  });

  it("leaves a newer link alone", async () => {
    const { form, email } = await endpoint();
    let newer = false;
    mockFetch(async () => {
      // Another send replaces the link while Resend is still answering this one.
      await db().update(emailAddresses).set({ tokenHash: "newer", tokenSentAt: NOW + 1 }).where(eq(emailAddresses.email, email));
      newer = true;
      return Response.json({}, { status: 503 });
    });
    await sendOwnerConfirmation(env, form, null, NOW);
    expect(newer).toBe(true);
    expect(await address(email)).toMatchObject({ tokenHash: "newer", tokenSentAt: NOW + 1 });
    expect(await refusals(form.id)).toBe(0);
  });

  it("keeps the inbox's daily limit as strict for emails that went", async () => {
    const { state, calls } = resend(refuse(429));
    const { form, email } = await endpoint();
    const limits = getLimits(env);
    for (let i = 1; i < limits.confirmationEmailsPerInboxPerDay; i++) await claimConfirmationEmail(env.DB, limits, email, NOW);
    await sendOwnerConfirmation(env, form, null, NOW);
    expect(await used("confirm_inbox", email)).toBe(limits.confirmationEmailsPerInboxPerDay - 1);
    // The last one goes to another of the inbox's endpoints: the retry waits for tomorrow's.
    await claimConfirmationEmail(env.DB, limits, email, NOW);
    state.answer = null;
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(0);
    expect(calls()).toHaveLength(1);
    expect(await sendMissedConfirmations(env, NOW + DAY)).toBe(1);
  });

  it("tells the owner who asked on an expired link's page that none went, and the button works again after", async () => {
    const { state } = resend(refuse(503));
    const { form, email } = await endpoint({ sentAt: Date.now() - 2 * DAY });
    await db().update(emailAddresses).set({ tokenHash: await sha256Hex("old-link") }).where(eq(emailAddresses.email, email));
    const press = async () => (await SELF.fetch("https://sendm8.test/confirm/old-link/resend", { method: "POST", headers: { origin: "https://sendm8.test", "cf-connecting-ip": "10.1.2.3" } })).text();
    expect(await press()).toContain("couldn&#39;t send a new link");
    expect(await refusals(form.id)).toBe(1);
    expect((await address(email))!.tokenHash).toBe(await sha256Hex("old-link"));
    state.answer = null;
    expect(await sendMissedConfirmations(env, Date.now())).toBe(1);
  });
});

describe("a confirmation Resend refuses for good", () => {
  for (const [status, name] of [[422, "validation_error"], [401, "invalid_api_key"]] as const) {
    it(`isn't tried again by itself after a ${status}, and is recorded`, async () => {
      const { calls } = resend(refuse(status, name));
      const { form, email } = await endpoint();
      await sendOwnerConfirmation(env, form, null, NOW);
      for (let t = MINUTE; t < 5 * DAY; t += 30 * MINUTE) await sendMissedConfirmations(env, NOW + t, REMIND_WITHIN_MS);
      expect(calls()).toHaveLength(1);
      expect((await errors()).map((e) => e.message)).toEqual([expect.stringContaining(`given up: ${status}`)]);
      expect(await used("confirm_inbox", email)).toBe(0);
    });
  }

  it("lets posts try once a day after that", async () => {
    const { state, calls } = resend(refuse(422));
    const { form } = await endpoint();
    await sendOwnerConfirmation(env, form, null, NOW);
    for (let i = 1; i <= 4; i++) await sendOwnerConfirmation(env, form, null, NOW + i * MINUTE);
    expect(calls()).toHaveLength(1);
    for (let i = 0; i < 3; i++) await sendOwnerConfirmation(env, form, null, NOW + DAY + i * MINUTE);
    expect(calls()).toHaveLength(2);
    expect(await pendingConfirmationNote(env, form, NOW + DAY + HOUR)).toMatchObject({ message: expect.stringContaining("couldn't send"), link: null });
    state.answer = null;
    expect(await sendOwnerConfirmation(env, form, null, NOW + 2 * DAY)).toBe(true);
    expect(await refusals(form.id)).toBe(0);
  });
});

describe("a confirmation Resend never answers", () => {
  const timeout = () => {
    throw new DOMException("The operation timed out", "TimeoutError");
  };

  it("is sent again at once as the very same email", async () => {
    const { state, calls } = resend(null);
    state.answer = () => {
      state.answer = null;
      return timeout();
    };
    const { form, email } = await endpoint();
    expect(await sendOwnerConfirmation(env, form, null, NOW)).toBe(true);
    const [first, second] = calls();
    expect(second!.rawBody).toBe(first!.rawBody);
    expect(second!.headers.get("idempotency-key")).toBe(first!.headers.get("idempotency-key"));
    expect(await sha256Hex(linkIn(second!.body))).toBe((await address(email))!.tokenHash);
    expect(await used("confirm_inbox", email)).toBe(1);
  });

  for (const [name, then] of [["another timeout", timeout], ["a 409 for the first still under way", refuse(409, "concurrent_idempotent_requests")], ["a 503", refuse(503)]] as const) {
    it(`keeps its link after ${name}, since that email may have arrived`, async () => {
      const { state, calls } = resend(null);
      state.answer = () => {
        state.answer = then;
        return timeout();
      };
      const { form, email } = await endpoint();
      expect(await sendOwnerConfirmation(env, form, null, NOW)).toBe(false);
      state.answer = null;
      for (const t of [MINUTE, HOUR, 25 * HOUR]) expect(await sendMissedConfirmations(env, NOW + t, REMIND_WITHIN_MS)).toBe(0);
      expect(calls()).toHaveLength(2);
      expect(await address(email)).toMatchObject({ tokenHash: await sha256Hex(linkIn(calls()[0]!.body)), tokenSentAt: NOW });
      expect(await used("confirm_inbox", email)).toBe(1);
      expect((await errors()).map((e) => e.message)).toEqual([expect.stringContaining("may not have been sent")]);
    });
  }
});

describe("the reminder", () => {
  it("is due again when Resend refuses it, and goes once", async () => {
    const { state, calls } = resend(refuse(429));
    const sentAt = NOW - 4 * DAY;
    const { email, earlier } = await endpoint({ sentAt, age: 4 * DAY });
    expect(await sendConfirmationReminders(env, NOW)).toBe(0);
    expect(await address(email)).toMatchObject({ tokenHash: earlier, tokenSentAt: sentAt, remindedAt: null });
    expect(await used("confirm_inbox", email)).toBe(0);
    state.answer = null;
    expect(await sendConfirmationReminders(env, NOW + HOUR)).toBe(1);
    expect(await sendConfirmationReminders(env, NOW + 2 * HOUR)).toBe(0);
    expect(calls()).toHaveLength(2);
  });

  it("is given up after as many refusals as a confirmation, or one for good", async () => {
    const { state, calls } = resend(refuse(503));
    await endpoint({ sentAt: NOW - 4 * DAY, age: 4 * DAY });
    for (let h = 0; h < 40; h++) await sendConfirmationReminders(env, NOW + h * HOUR);
    expect(calls()).toHaveLength(MAX_REFUSALS);
    state.answer = refuse(422);
    const other = await endpoint({ sentAt: NOW - 4 * DAY, age: 4 * DAY });
    for (let h = 0; h < 5; h++) await sendConfirmationReminders(env, NOW + h * HOUR);
    expect(calls()).toHaveLength(MAX_REFUSALS + 1);
    expect(await address(other.email)).toMatchObject({ tokenHash: other.earlier, remindedAt: NOW });
    expect((await errors()).reduce((n, e) => n + e.count, 0)).toBe(2);
  });

  it("leaves an address to the sweep while a refused confirmation is owed to it, and follows a day later", async () => {
    const { state, calls } = resend(refuse(503));
    const { form, email } = await endpoint({ sentAt: NOW - 25 * HOUR, age: 25 * HOUR });
    // A visitor's post asks for the day's fresh link, and Resend refuses it.
    await sendOwnerConfirmation(env, form, null, NOW);
    expect(await refusals(form.id)).toBe(1);
    expect(await sendConfirmationReminders(env, NOW)).toBe(0);
    expect(calls()).toHaveLength(1);
    state.answer = null;
    expect(await sendConfirmationReminders(env, NOW + MINUTE)).toBe(0);
    expect(await sendMissedConfirmations(env, NOW + MINUTE)).toBe(1);
    expect(await address(email)).toMatchObject({ tokenSentAt: NOW + MINUTE, remindedAt: null });
    // One email a day at most: the reminder waits out the fresh link, then goes, once.
    expect(await sendConfirmationReminders(env, NOW + 23 * HOUR)).toBe(0);
    expect(await sendConfirmationReminders(env, NOW + 25 * HOUR)).toBe(1);
    expect(await sendConfirmationReminders(env, NOW + 50 * HOUR)).toBe(0);
    expect(calls()).toHaveLength(3);
  });

  it("never makes two emails in a day with a visitor's post, whichever comes first", async () => {
    const { calls } = resend(null);
    const { form } = await endpoint({ sentAt: NOW - 25 * HOUR, age: 25 * HOUR });
    expect(await sendConfirmationReminders(env, NOW)).toBe(1);
    expect(await sendOwnerConfirmation(env, form, null, NOW + MINUTE)).toBe(false);
    const other = await endpoint({ sentAt: NOW - 25 * HOUR, age: 25 * HOUR });
    expect(await sendOwnerConfirmation(env, other.form, null, NOW)).toBe(true);
    expect(await sendConfirmationReminders(env, NOW + MINUTE)).toBe(0);
    expect(calls()).toHaveLength(2);
  });
});
