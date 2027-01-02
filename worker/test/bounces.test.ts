import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messagesFor } from "@sendm8/shared/i18n";
import { emailAddresses, emailSuppressions, forms, usageDaily } from "../src/db/schema";
import { sendSystemEmail } from "../src/email/sender";
import { suppress } from "../src/email/suppression";
import worker from "../src/index";
import { verifyWebhookSignature } from "../src/lib/webhook-signature";
import { dayKey } from "../src/lib/time";
import { BOUNCE_DOMAIN_SCOPE, bounceDomain, domainBouncing } from "../src/pipeline/bounce-breaker";
import { confirmZeroSignup, sendConfirmationReminders } from "../src/pipeline/zero-signup";
import { addAddress, api, createUser, db, mockFetch, postForm, postJson, signIn, waitFor } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
});

const SECRET = env.RESEND_WEBHOOK_SECRET!;
let counter = 0;
// Each on a domain of its own, so these bounces never add up to a domain's bounce breaker.
const address = () => `bounce${Date.now()}${counter}@d${counter++}.bounce-test.dev`;

/** Signs a body the way Svix does, so the tests exercise the real verification. */
async function sign(body: string, { id = `msg_${counter++}`, at = Date.now(), secret = SECRET } = {}) {
  const timestamp = String(Math.floor(at / 1000));
  const bytes = Uint8Array.from(atob(secret.slice(6)), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`)));
  return { "svix-id": id, "svix-timestamp": timestamp, "svix-signature": `v1,${btoa(String.fromCharCode(...mac))}` };
}

async function deliverEvent(event: unknown, headers?: Record<string, string>) {
  const body = JSON.stringify(event);
  return SELF.fetch("https://sendm8.test/api/webhooks/resend", {
    method: "POST",
    headers: { "content-type": "application/json", ...(headers ?? (await sign(body))) },
    body,
  });
}

const bounced = (to: string[], type = "Permanent") => ({ type: "email.bounced", data: { to, bounce: { type, subType: "General", message: "The recipient's mailbox doesn't exist" } } });
const suppressedRow = (email: string) => db().select().from(emailSuppressions).where(eq(emailSuppressions.email, email.toLowerCase())).get();

describe("webhook signatures", () => {
  const body = '{"type":"email.bounced"}';
  const parts = (h: Record<string, string>) => ({ id: h["svix-id"]!, timestamp: h["svix-timestamp"]!, signature: h["svix-signature"]! });

  it("accepts a genuine signature, and refuses anything else", async () => {
    const good = await sign(body);
    expect(await verifyWebhookSignature(SECRET, parts(good), body)).toBe(true);
    // A tampered body, the wrong secret, missing headers and a mangled signature.
    expect(await verifyWebhookSignature(SECRET, parts(good), body + " ")).toBe(false);
    expect(await verifyWebhookSignature("whsec_" + btoa("a different secret"), parts(good), body)).toBe(false);
    expect(await verifyWebhookSignature(SECRET, { id: null, timestamp: null, signature: null }, body)).toBe(false);
    expect(await verifyWebhookSignature(SECRET, { ...parts(good), signature: "v1,not-base64!!" }, body)).toBe(false);
    expect(await verifyWebhookSignature(SECRET, { ...parts(good), signature: "v2," + good["svix-signature"]!.slice(3) }, body)).toBe(false);
  });

  it("takes any one of several signatures, as during a secret rotation", async () => {
    const good = await sign(body);
    const header = `v1,${btoa("stale")} ${good["svix-signature"]}`;
    expect(await verifyWebhookSignature(SECRET, { ...parts(good), signature: header }, body)).toBe(true);
  });

  it("refuses a request that's too old or from the future, so captures can't be replayed", async () => {
    const old = await sign(body, { at: Date.now() - 10 * 60_000 });
    expect(await verifyWebhookSignature(SECRET, parts(old), body)).toBe(false);
    const future = await sign(body, { at: Date.now() + 10 * 60_000 });
    expect(await verifyWebhookSignature(SECRET, parts(future), body)).toBe(false);
  });
});

describe("Resend webhook", () => {
  it("records a hard bounce, alerts the operator once, and says nothing about anyone else", async () => {
    const http = mockFetch();
    const gone = address();
    const res = await deliverEvent(bounced([gone.toUpperCase()]));
    expect(res.status).toBe(200);
    expect(await suppressedRow(gone)).toMatchObject({ reason: "bounce" });
    await waitFor(async () => (http.to("alerts.example.com").length > 0 ? true : undefined));

    // Resend retries and repeats: the same address again is a no-op, with no second alert.
    const before = http.to("alerts.example.com").length;
    expect((await deliverEvent(bounced([gone]))).status).toBe(200);
    await new Promise((r) => setTimeout(r, 50));
    expect(http.to("alerts.example.com")).toHaveLength(before);
  });

  it("records every recipient, and spam complaints too", async () => {
    mockFetch();
    const [a, b, c] = [address(), address(), address()];
    await deliverEvent(bounced([a, b]));
    expect(await suppressedRow(a)).toBeTruthy();
    expect(await suppressedRow(b)).toBeTruthy();
    await deliverEvent({ type: "email.complained", data: { to: [c] } });
    expect(await suppressedRow(c)).toMatchObject({ reason: "complaint" });
  });

  it("records an address on Resend's own suppression list, without counting it as a new bounce at its domain", async () => {
    const http = mockFetch();
    const session = await signIn();
    const blocked = address();
    const added = await api<{ data: { id: string } }>("/emails", { method: "POST", body: { email: blocked }, headers: session.headers });
    expect(added.status).toBe(201);

    // Resend took that email and then didn't send it. It says so once per email.
    const event = { type: "email.suppressed", data: { to: [blocked] } };
    expect((await deliverEvent(event)).status).toBe(200);
    expect((await deliverEvent(event)).status).toBe(200);
    expect(await suppressedRow(blocked)).toMatchObject({ reason: "bounce", detail: "on Resend's suppression list" });
    const alerts = await waitFor(async () => {
      const sent = http.to("alerts.example.com");
      return sent.length ? sent : undefined;
    });
    expect(JSON.stringify(alerts)).toContain("Resend blocked an email");

    // Asking for another link straight away says so too, not that one was just sent.
    const again = await api<{ error: { code: string } }>(`/emails/${added.body.data.id}/resend`, { method: "POST", headers: session.headers });
    expect(again.body.error.code).toBe("email_bounced");

    // The dashboard says so, rather than that it was sent.
    const list = await api<{ data: { email: string; bounced?: boolean }[] }>("/emails", { headers: session.headers });
    expect(list.body.data.find((a) => a.email === blocked)?.bounced).toBe(true);
    expect(await db().select().from(usageDaily).where(and(eq(usageDaily.scope, BOUNCE_DOMAIN_SCOPE), eq(usageDaily.scopeId, bounceDomain(blocked)!))).all()).toEqual([]);
  });

  it("ignores soft bounces and events it doesn't care about, which can recover", async () => {
    mockFetch();
    const soft = address();
    for (const event of [bounced([soft], "Transient"), bounced([soft], "Undetermined"), { type: "email.delivered", data: { to: [soft] } }, { type: "email.opened", data: {} }]) {
      const res = await deliverEvent(event);
      expect(res.status).toBe(200);
      expect(((await res.json()) as { ignored?: string }).ignored).toBeTruthy();
    }
    expect(await suppressedRow(soft)).toBeUndefined();
  });

  it("refuses unsigned, forged and stale requests, and does nothing without a secret", async () => {
    mockFetch();
    const victim = address();
    const event = bounced([victim]);
    const body = JSON.stringify(event);
    expect((await deliverEvent(event, {})).status).toBe(401);
    expect((await deliverEvent(event, await sign(body, { secret: "whsec_" + btoa("attacker's own secret") }))).status).toBe(401);
    expect((await deliverEvent(event, await sign(body, { at: Date.now() - 10 * 60_000 }))).status).toBe(401);
    expect(await suppressedRow(victim)).toBeUndefined();

    const noSecret = await worker.fetch(
      new Request("https://sendm8.test/api/webhooks/resend", { method: "POST", headers: await sign(body), body }),
      { ...env, RESEND_WEBHOOK_SECRET: undefined } as Env,
      { waitUntil: () => {}, passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext,
    );
    expect(noSecret.status).toBe(404);
    expect(await suppressedRow(victim)).toBeUndefined();
  });

  it("rejects bodies that aren't JSON or are huge", async () => {
    const bad = "not json";
    expect((await SELF.fetch("https://sendm8.test/api/webhooks/resend", { method: "POST", headers: await sign(bad), body: bad })).status).toBe(400);
    const huge = "x".repeat(200_000);
    expect((await SELF.fetch("https://sendm8.test/api/webhooks/resend", { method: "POST", headers: await sign(huge), body: huge })).status).toBe(413);
  });
});

describe("what a suppressed address changes", () => {
  it("system emails to it are skipped without calling Resend, and others in the same message still go", async () => {
    const http = mockFetch();
    const gone = address();
    const fine = address();
    await suppress(db(), gone, "bounce", "test");

    const skipped = await sendSystemEmail(env, { to: [gone], subject: "hi", html: "<p>hi</p>", text: "hi" });
    expect(skipped).toMatchObject({ ok: false, retryable: false });
    expect(http.emails()).toHaveLength(0);

    await sendSystemEmail(env, { to: [gone, fine], subject: "hi", html: "<p>hi</p>", text: "hi" });
    expect(http.emails().map((e) => e.to)).toEqual([[fine]]);
  });

  it("an email endpoint on a bounced address stores the submission but sends no confirmation, and doesn't burn the cooldown", async () => {
    const http = mockFetch();
    const gone = address();
    await suppress(db(), gone, "bounce", "test");

    expect((await postJson(gone, { message: "hello" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0] === gone)).toHaveLength(0);
    const row = await db().select().from(emailAddresses).where(eq(emailAddresses.email, gone)).get();
    expect(row?.tokenSentAt ?? null).toBeNull();
  });

  it("a reminder is never sent to a bounced address", async () => {
    const http = mockFetch();
    const gone = address();
    await postForm(gone, { message: "a real enquiry" }, { referer: "https://real-site.dev/" });
    await waitFor(async () => http.emails().find((e) => e.to[0] === gone));
    await db().update(emailAddresses).set({ tokenSentAt: Date.now() - 4 * 86_400_000 }).where(eq(emailAddresses.email, gone));

    await suppress(db(), gone, "bounce", "test");
    const before = http.emails().length;
    await sendConfirmationReminders(env);
    expect(http.emails().slice(before).filter((e) => e.to[0] === gone)).toHaveLength(0);
  });

  it("says a bounced address can't be verified, without spending an email or starting the resend wait", async () => {
    const http = mockFetch();
    const session = await signIn();
    const gone = address();
    await deliverEvent(bounced([gone]));
    const sentBefore = http.emails().length;

    const added = await api<{ error: { code: string } }>("/emails", { method: "POST", body: { email: gone }, headers: session.headers });
    expect(added.status).toBe(422);
    expect(added.body.error.code).toBe("email_bounced");

    // The address is kept, and asking again straight away says the same rather than "we just sent one".
    const list = await api<{ data: { id: string; email: string; bounced?: boolean }[] }>("/emails", { headers: session.headers });
    const kept = list.body.data.find((a) => a.email === gone)!;
    expect(kept.bounced).toBe(true);
    const again = await api<{ error: { code: string } }>(`/emails/${kept.id}/resend`, { method: "POST", headers: session.headers });
    expect(again.body.error.code).toBe("email_bounced");
    expect(http.emails()).toHaveLength(sentBefore);

    // Once the block is cleared, the same address gets its link.
    await env.DB.prepare("DELETE FROM email_suppressions WHERE email = ?").bind(gone).run();
    expect((await api(`/emails/${kept.id}/resend`, { method: "POST", headers: session.headers })).status).toBe(200);
    expect(http.emails()).toHaveLength(sentBefore + 1);
  });

  it("the dashboard marks an address as bounced", async () => {
    mockFetch();
    const owner = await createUser();
    const gone = address();
    const fine = address();
    await addAddress(owner.id, gone, true);
    await addAddress(owner.id, fine, true);
    await suppress(db(), gone, "complaint", "spam complaint");

    const session = await signIn(owner.id);
    const list = await api<{ data: { email: string; bounced?: boolean }[] }>("/emails", { headers: session.headers });
    expect(list.body.data.find((a) => a.email === gone)?.bounced).toBe(true);
    expect(list.body.data.find((a) => a.email === fine)?.bounced).toBe(false);
  });
});

describe("the bounce breaker on new endpoints", () => {
  type Failure = { ok: false; error: { code: string; message: string } };
  const bounceCount = (domain: string, day = dayKey(Date.now())) =>
    db()
      .select({ n: usageDaily.emails })
      .from(usageDaily)
      .where(and(eq(usageDaily.scope, BOUNCE_DOMAIN_SCOPE), eq(usageDaily.scopeId, domain), eq(usageDaily.day, day)))
      .get();
  const formFor = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
  const signUp = (owner: string, headers: Record<string, string> = {}) =>
    SELF.fetch(`https://sendm8.test/l/${owner}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": "198.51.100.40", ...headers },
      body: JSON.stringify({ email: `fan${counter++}@elsewhere.dev` }),
    });
  const breakerAlerts = (http: ReturnType<typeof mockFetch>, domain: string) => http.to("alerts.example.com").filter((r) => r.rawBody?.includes(`New email endpoints paused for ${domain}`));

  it("trips on the second hard bounce at a domain in a day, refuses new endpoints there, and alerts once", async () => {
    const http = mockFetch();
    const domain = `burst${Date.now()}.dev`;

    // A form at the domain its owner confirmed before any of this.
    const owner = `owner@${domain}`;
    expect((await postJson(owner, { message: "first" })).status).toBe(200);
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === owner));
    expect(await confirmZeroSignup(env, sent.text.match(/\/confirm\/([\w-]+)/)![1]!)).not.toBeNull();

    // A script's confirmations bounce. Resend repeating the first event counts it once.
    await deliverEvent(bounced([`sales+x-attachment-1-y@${domain}`]));
    await deliverEvent(bounced([`sales+x-attachment-1-y@${domain}`]));
    expect(await bounceCount(domain)).toEqual({ n: 1 });
    expect(await domainBouncing(env, `hr@${domain}`)).toBe(false);
    // Matched as a blocklist domain is: any case, trailing dots.
    await deliverEvent(bounced([`INFO+x-attachment-1-y@${domain.toUpperCase()}.`]));
    expect(await bounceCount(domain)).toEqual({ n: 2 });
    await waitFor(async () => breakerAlerts(http, domain).length > 0);

    // The third request for a new endpoint there is refused: a test post, a real one, a list, in any spelling.
    for (const res of [
      await postJson(`hr+x-attachment-1-y@${domain}`, { name: "x", message: "y", _test: true }),
      await postJson(`HR@${domain.toUpperCase()}.`, { message: "hello" }),
      await signUp(`news@${domain}`),
    ]) {
      expect(res.status).toBe(429);
      expect((await res.json<Failure>()).error.code).toBe("domain_bouncing");
      expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
      expect(Number(res.headers.get("retry-after"))).toBeLessThanOrEqual(86_400);
    }
    expect(await formFor(`hr+x-attachment-1-y@${domain}`)).toBeUndefined();
    expect(await formFor(`hr@${domain}`)).toBeUndefined();
    expect(await formFor(`news@${domain}`)).toBeUndefined();
    // In the visitor's language, as every refusal is.
    const french = await postForm(`ventes@${domain}`, { message: "bonjour" }, { "accept-language": "fr" });
    expect(french.status).toBe(429);
    expect(await french.text()).toContain(messagesFor("fr").visitor.domain_bouncing.slice(0, 40));

    // The form already confirmed there still delivers.
    const before = http.emails().length;
    expect((await postJson(owner, { message: "a real enquiry" }, { "user-agent": "Mozilla/5.0 Test", referer: `https://www.${domain}/contact` })).status).toBe(200);
    await waitFor(async () => http.emails().slice(before).find((e) => e.to[0] === owner));
    // Other domains open as usual.
    expect((await postJson(`hr@other-${domain}`, { message: "hello" })).status).toBe(200);

    // A third bounce counts no further and sends no second alert.
    const third = `ops+x@${domain}`;
    await deliverEvent(bounced([third]));
    // The count stops at the limit, so only the address's own "An address bounced" alert goes.
    await waitFor(async () => http.to("alerts.example.com").some((r) => r.rawBody?.includes(`op•••@${domain}`)) || undefined);
    expect(await bounceCount(domain)).toEqual({ n: 2 });
    expect(breakerAlerts(http, domain)).toHaveLength(1);
  });

  it("never trips for a big mail provider", async () => {
    mockFetch();
    for (let i = 0; i < 3; i++) await deliverEvent(bounced([`made.up.${Date.now()}${i}@gmail.com`]));
    await deliverEvent(bounced([`made.up.${Date.now()}@GMail.com.`]));
    expect(await bounceCount("gmail.com")).toBeUndefined();
    expect(bounceDomain("kim@gmail.com")).toBeNull();
    expect(await domainBouncing(env, "someone.new@gmail.com")).toBe(false);
    expect((await postJson(`someone.new${Date.now()}@gmail.com`, { message: "hello" })).status).toBe(200);
  });

  it("opens again the next UTC day", async () => {
    mockFetch();
    const domain = `yesterday${Date.now()}.dev`;
    const yesterday = dayKey(Date.now() - 86_400_000);
    await db().insert(usageDaily).values({ scope: BOUNCE_DOMAIN_SCOPE, scopeId: domain, day: yesterday, submissions: 0, emails: 5 });
    expect(await domainBouncing(env, `hr@${domain}`, Date.now() - 86_400_000)).toBe(true);
    expect(await domainBouncing(env, `hr@${domain}`)).toBe(false);
    expect((await postJson(`hr@${domain}`, { message: "hello", _test: true })).status).toBe(200);
    expect(await formFor(`hr@${domain}`)).toMatchObject({ status: "pending_confirmation" });
  });

  it("is off at 0", async () => {
    const domain = `off${Date.now()}.dev`;
    await db().insert(usageDaily).values({ scope: BOUNCE_DOMAIN_SCOPE, scopeId: domain, day: dayKey(Date.now()), submissions: 0, emails: 9 });
    expect(await domainBouncing(env, `hr@${domain}`)).toBe(true);
    expect(await domainBouncing({ ...env, LIMITS_JSON: '{"bouncesPerDomainPerDay": 0}' } as Env, `hr@${domain}`)).toBe(false);
  });
});
