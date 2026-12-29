import type { SubmitTestReport } from "@sendm8/shared";
import { messagesFor } from "@sendm8/shared/i18n";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { cleanup } from "../src/cron";
import { hashIp } from "../src/lib/crypto";
import { claimFormsForAddresses, confirmZeroSignup, declineZeroSignup } from "../src/pipeline/zero-signup";
import { blocklist, forms, usageDaily } from "../src/db/schema";
import { encryptSecret } from "../src/lib/secrets";
import { dayKey } from "../src/lib/time";
import { addChannel, api, createForm, createUser, db, DISCORD_URL, listSubmissions, mockFetch, postForm, postJson, randomIp, signIn, waitFor } from "./helpers";

type Failure = { ok: false; error: { code: string; message: string } };

let counter = 0;
/** Each at a domain of its own, since only a few new forms open at one an hour (domain-forms.ts). */
const uniqueEmail = () => `tester${Date.now()}${counter}@d${counter++}.test-mode.dev`;
const formFor = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
const usage = (scope: string, scopeId: string) =>
  db()
    .select()
    .from(usageDaily)
    .where(and(eq(usageDaily.scope, scope), eq(usageDaily.scopeId, scopeId), eq(usageDaily.day, dayKey(Date.now()))))
    .get();

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a test submission to a new email endpoint", () => {
  it("opens the endpoint and emails the confirmation, but stores no message", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const res = await postJson(email, { name: "Setup check", email: "assistant@yourstudio.com", message: "Testing the form", _test: "1", _site: "yourstudio.com" }, { "user-agent": "curl/8.7.1" });

    expect(res.status).toBe(200);
    const body = await res.json<SubmitTestReport>();
    expect(body).toMatchObject({
      ok: true,
      test: true,
      stored: false,
      outcome: "waiting",
      form_status: "pending",
      created: true,
      pending: "confirmation",
      status_url: expect.stringContaining("/f/status/"),
      spam: { verdict: "delivered", reasons: ["no_browser"] },
      special_fields: ["_test", "_site"],
      ignored_fields: [],
      reply_to: "assistant@yourstudio.com",
      origin: { host: null, allowed: true },
      captcha: "not_required",
      errors: [],
    });
    expect(body.message).toMatch(/^Test received, nothing stored\. Delivery starts once the owner confirms: we're emailing a confirmation link to t…@d\d+\.test-mode\.dev now\./);
    expect(body).not.toHaveProperty("id");

    const form = await formFor(email);
    expect(form?.status).toBe("pending_confirmation");
    expect(form?.settings.locale).toBe("en");
    expect(await listSubmissions(form!.id)).toEqual([]);
    // Nothing counts against the form's month.
    expect(await usage("form", form!.id)).toBeUndefined();

    // The confirmation says a form was set up, never that a message waits.
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    const t = messagesFor("en").email.confirm;
    expect(sent.html).toContain(t.scriptedHeading);
    expect(sent.html).not.toContain("waiting for you");
    expect(sent.text).toContain("yourstudio.com");
  });

  it("can be marked with a header instead, and then answers JSON whatever it posts", async () => {
    mockFetch();
    const email = uniqueEmail();
    const res = await postForm(email, { message: "Testing" }, { "x-sendm8-test": "1", accept: "text/html" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ test: true, outcome: "waiting", created: true, special_fields: [] });
    expect(await listSubmissions((await formFor(email))!.id)).toEqual([]);
  });

  it("goes through the caps on new endpoints, like a first real submission", async () => {
    mockFetch();
    const ip = randomIp();
    const perIp = getLimits(env).zeroSignupFormsPerIpPerDay;
    for (let i = 0; i < perIp; i++) {
      expect((await postJson(uniqueEmail(), { message: "Testing", _test: "1" }, { "cf-connecting-ip": ip })).status).toBe(200);
    }
    const email = uniqueEmail();
    const refused = await postJson(email, { message: "Testing", _test: "1" }, { "cf-connecting-ip": ip });
    expect(refused.status).toBe(429);
    expect((await refused.json<Failure>()).error.code).toBe("too_many_new_forms");
    expect(await formFor(email)).toBeUndefined();
  });

  it("refuses blocked senders as a real submission would, saying no more", async () => {
    mockFetch();
    await db().insert(blocklist).values({ type: "email_domain", value: "blocked-sender.dev", createdAt: Date.now() });
    const email = uniqueEmail();
    const res = await postJson(email, { email: "x@blocked-sender.dev", message: "Testing", _test: "1" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, error: { code: "blocked", message: expect.any(String) } });
    expect(await formFor(email)).toBeUndefined();
  });

  it("sets nothing up when a real submission like it wouldn't be delivered, and doesn't say whether the endpoint exists", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const ip = randomIp();
    const invalid = await postJson(email, { email: "not an address", message: "Testing", _test: "1" }, { "cf-connecting-ip": ip });
    expect(invalid.status).toBe(200);
    const report = await invalid.json<SubmitTestReport>();
    expect(report).toMatchObject({ outcome: "refused", errors: [{ field: "email", code: "invalid_email" }] });
    expect(report).not.toHaveProperty("form_status");
    expect(report.message).toContain("Nothing was stored or set up");

    const honeypot = await postJson(email, { message: "Testing", _gotcha: "filled", _test: "1" }, { "cf-connecting-ip": ip });
    expect(await honeypot.json()).toMatchObject({ outcome: "spam", spam: { verdict: "spam", reasons: ["honeypot"] } });

    const spammy = await postJson(email, { message: "Cheap viagra and casino bonus at https://a.example https://b.example https://c.example", _test: "1" });
    expect(await spammy.json()).toMatchObject({ outcome: "spam", spam: { verdict: "spam" } });

    expect(await formFor(email)).toBeUndefined();
    // None of them used up a new endpoint for the IP.
    expect(await usage("zero_signup_ip", ip)).toBeUndefined();
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(0);
  });
});

describe("a test submission to an existing form", () => {
  it("reports that a real one would be delivered, and delivers and counts nothing", async () => {
    const http = mockFetch();
    const form = await createForm();
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const res = await postJson(
      form.id,
      { name: "Shift report", replyTo: "lead@cafe.co", _subject: "Tuesday close", _captcha: "false", "g-recaptcha-response": "x", _test: "true" },
      { "user-agent": "node" },
    );
    expect(await res.json()).toMatchObject({
      outcome: "delivered",
      form_status: "active",
      special_fields: ["_subject", "_test", "replyTo"],
      ignored_fields: ["_captcha", "g-recaptcha-response"],
      reply_to: "lead@cafe.co",
    });
    expect(await listSubmissions(form.id)).toEqual([]);
    expect(await usage("form", form.id)).toBeUndefined();
    await new Promise((r) => setTimeout(r, 50));
    expect(http.to("discord.com")).toHaveLength(0);
  });

  it("reports a site the form doesn't take posts from, and the redirect it would use", async () => {
    mockFetch();
    const form = await createForm({ allowedOrigins: ["yourstudio.com"] });
    const elsewhere = await postJson(form.id, { message: "hi", _test: "1" }, { origin: "https://preview.vercel.app" });
    expect(elsewhere.status).toBe(200);
    const report = await elsewhere.json<SubmitTestReport>();
    expect(report).toMatchObject({ outcome: "refused", origin: { host: "preview.vercel.app", allowed: false } });
    expect(report.message).toContain("doesn't accept submissions from preview.vercel.app");

    const home = await postJson(form.id, { message: "hi", _next: "https://yourstudio.com/thanks", _test: "1" }, { origin: "https://yourstudio.com" });
    expect(await home.json()).toMatchObject({ outcome: "delivered", origin: { host: "yourstudio.com", allowed: true }, next: "https://yourstudio.com/thanks" });
  });

  it("reports a missing Turnstile token on a form that requires one, and checks a token it's given", async () => {
    mockFetch((req) => (req.url.startsWith("https://challenges.cloudflare.com/") ? Response.json({ success: true }) : undefined));
    const form = await createForm({ turnstileSecretEnc: await encryptSecret(env, "0x4AAAAAAAsecret") });
    const missing = await postJson(form.id, { message: "hi", _test: "1" });
    expect(missing.status).toBe(200);
    expect(await missing.json()).toMatchObject({ outcome: "refused", captcha: "missing" });

    const passed = await postJson(form.id, { message: "hi", _test: "1", "cf-turnstile-response": "tok" });
    expect(await passed.json()).toMatchObject({ outcome: "delivered", captcha: "passed" });
    expect(await listSubmissions(form.id)).toEqual([]);
  });

  it("sends a waiting form's owner no second confirmation inside 24 hours, as a real submission wouldn't", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "Testing", _test: "1" });
    await waitFor(async () => http.emails().find((e) => e.to[0] === email));

    const again = await postJson(email, { message: "Testing again", _test: "1" });
    const report = await again.json<SubmitTestReport>();
    expect(report).toMatchObject({ outcome: "waiting", form_status: "pending", status_url: expect.any(String) });
    expect(report).not.toHaveProperty("created");
    expect(report.message).toContain("Test received, nothing stored. Delivery starts once the owner clicks the confirmation link we emailed");
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(1);

    // A real message afterwards is the first one waiting.
    const real = await postJson(email, { message: "A real question" });
    expect(await real.json()).toMatchObject({ ok: true, pending: "confirmation", message: expect.stringMatching(/^Stored\./) });
  });
});

describe("the request a test post opens an endpoint with", () => {
  const BOT_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
  /** A test post as a script sends one, from a known IP and country, naming a page and a site. */
  const testPost = (endpoint: string, ip: string, body: Record<string, string> = {}) =>
    SELF.fetch(`https://sendm8.test/f/${endpoint}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": ip, "user-agent": BOT_UA, referer: "https://shopfront.dev/contact" },
      body: JSON.stringify({ name: "x", message: "y", _test: "1", ...body }),
      cf: { country: "ID" },
    });

  it("is kept on the form, as much as a first message's meta would keep, and never shown to the owner", async () => {
    mockFetch();
    const email = uniqueEmail();
    const ip = randomIp();
    expect((await testPost(email, ip, { _site: "shopfront.dev", _via: "llms", _replyto: "visitor@elsewhere.dev", _cc: "cc@elsewhere.dev" })).status).toBe(200);

    const form = await formFor(email);
    expect(form?.settings.opener).toEqual({
      ipHash: await hashIp(env.IP_HASH_SECRET, ip),
      country: "ID",
      userAgent: BOT_UA,
      referrer: "https://shopfront.dev/contact",
      // Someone's addresses belong to a message nobody kept, so they aren't kept here either.
      special: { _via: "llms", _site: "shopfront.dev" },
      spamReasons: [],
      test: true,
      at: expect.any(Number),
    });
    // Still no message.
    expect(await listSubmissions(form!.id)).toEqual([]);

    // A second test post to the same endpoint opens nothing, so it changes nothing.
    await testPost(email, randomIp());
    expect((await formFor(email))?.settings.opener?.ipHash).toBe(await hashIp(env.IP_HASH_SECRET, ip));
  });

  it("isn't in the owner's view of the form, even before it's cleared", async () => {
    const owner = await signIn();
    const form = await createForm({ userId: owner.userId, settings: { opener: { ipHash: "a".repeat(32), country: "ID", userAgent: null, referrer: null, special: {}, spamReasons: [], test: true, at: 1 } } });
    const { body } = await api<{ data: { settings: Record<string, unknown> } }>(`/forms/${form.id}`, { headers: owner.headers });
    expect(body.data.settings).not.toHaveProperty("opener");
  });

  it("goes when the owner confirms the endpoint, says Not me, or claims it", async () => {
    const http = mockFetch();
    const token = async (email: string) => (await waitFor(async () => http.emails().find((e) => e.to[0] === email))).text.match(/\/confirm\/([\w-]+)/)![1]!;

    const confirmed = uniqueEmail();
    await testPost(confirmed, randomIp());
    expect((await formFor(confirmed))?.settings.opener).toBeDefined();
    expect(await confirmZeroSignup(env, await token(confirmed))).not.toBeNull();
    expect(await formFor(confirmed)).toMatchObject({ status: "active", settings: { locale: "en" } });
    expect((await formFor(confirmed))?.settings).not.toHaveProperty("opener");

    const declined = uniqueEmail();
    await testPost(declined, randomIp());
    expect(await declineZeroSignup(env, await token(declined))).not.toBeNull();
    expect((await formFor(declined))?.settings).not.toHaveProperty("opener");

    const claimed = uniqueEmail();
    await testPost(claimed, randomIp());
    const user = await createUser({ email: claimed });
    expect((await claimFormsForAddresses(env, user.id, [claimed])).formIds).toHaveLength(1);
    expect(await formFor(claimed)).toMatchObject({ userId: user.id, status: "active" });
    expect((await formFor(claimed))?.settings).not.toHaveProperty("opener");
  });

  it("goes after submissionRetentionDays, when a first message would", async () => {
    const opener = { ipHash: "b".repeat(32), country: null, userAgent: null, referrer: null, special: {}, spamReasons: [], test: true as const, at: 1 };
    const old = await createForm({ userId: null, ownerEmail: uniqueEmail(), status: "disabled", createdAt: Date.now() - 400 * 86_400_000, settings: { opener, locale: "en" } });
    const recent = await createForm({ userId: null, ownerEmail: uniqueEmail(), status: "disabled", settings: { opener } });
    const settingsOf = async (id: string) => (await db().select().from(forms).where(eq(forms.id, id)).get())!.settings;

    // Kept for good by default, as messages are.
    await cleanup(env, Date.now());
    expect((await settingsOf(old.id)).opener).toBeDefined();

    await cleanup({ ...env, LIMITS_JSON: '{"submissionRetentionDays": 365}' } as Env, Date.now());
    expect(await settingsOf(old.id)).toEqual({ locale: "en" });
    expect((await settingsOf(recent.id)).opener).toBeDefined();
  });
});
