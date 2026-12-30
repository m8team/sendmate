import { SELF } from "cloudflare:test";
import { messagesFor } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { forms, usageDaily } from "../src/db/schema";
import { escapeHtml, ipNetwork } from "../src/lib/http";
import { dayKey } from "../src/lib/time";
import { createForm, db, listSubmissions, postForm, postJson } from "./helpers";

describe("POST /f/:formId", () => {
  it("stores a plain HTML form post and redirects to the thank-you page", async () => {
    const form = await createForm();
    const res = await postForm(form.id, { name: "Jess", email: "jess@example.com", interests: ["forms", "mates"] }, { referer: "https://jess.dev/contact" });

    expect(res.status).toBe(303);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/thanks");
    expect(location.searchParams.get("back")).toBe("https://jess.dev/contact");

    const [row] = await listSubmissions(form.id);
    expect(row?.data).toEqual({ name: "Jess", email: "jess@example.com", interests: ["forms", "mates"] });
    expect(row?.status).toBe("ok");
    expect(row?.meta.ipHash).toMatch(/^[0-9a-f]{32}$/);
  });

  it("accepts JSON and responds with JSON + CORS", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { email: "a@b.co", count: 3, tags: ["x", "y"], nested: { a: 1 } }, { origin: "https://site.com" });

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://site.com");
    const body = await res.json<{ ok: boolean; id: string }>();
    expect(body.ok).toBe(true);

    const [row] = await listSubmissions(form.id);
    expect(row?.id).toBe(body.id);
    expect(row?.data).toEqual({ email: "a@b.co", count: "3", tags: ["x", "y"], nested: '{"a":1}' });
  });

  it("accepts multipart form data, keeping files out of the field data", async () => {
    const form = await createForm();
    const data = new FormData();
    data.append("message", "hello");
    data.append("attachment", new File(["abc"], "a.txt"));
    const res = await SELF.fetch(`https://sendm8.test/f/${form.id}`, { method: "POST", body: data, redirect: "manual", headers: { accept: "application/json" } });

    expect(res.status).toBe(200);
    const [row] = await listSubmissions(form.id);
    expect(row?.data).toEqual({ message: "hello" });
    expect(row?.meta.files).toMatchObject([{ field: "attachment", name: "a.txt", size: 3 }]);
  });

  it("supports Formspree special fields and strips them from data", async () => {
    const form = await createForm();
    const res = await postForm(
      form.id,
      { email: "a@b.co", _subject: "New lead", _replyto: "a@b.co", _next: "https://mysite.com/thanks", "cf-turnstile-response": "tok" },
      { origin: "https://mysite.com" },
    );

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://mysite.com/thanks");
    const [row] = await listSubmissions(form.id);
    expect(row?.data).toEqual({ email: "a@b.co" });
    expect(row?.meta.special).toEqual({ _subject: "New lead", _replyto: "a@b.co" });
  });

  it("reads reply_to and replyTo as _replyto, but never `to`", async () => {
    const form = await createForm();
    await postJson(form.id, { message: "Order 1042 shipped", reply_to: "buyer@shop.co", to: "someone-else@else.co" });
    await postJson(form.id, { message: "Shift report", replyTo: "lead@cafe.co" });
    await postJson(form.id, { message: "Both", _replyto: "first@cafe.co", reply_to: "second@cafe.co" });
    const rows = (await listSubmissions(form.id)).sort((a, b) => a.id.localeCompare(b.id));

    expect(rows[0]?.meta.special._replyto).toBe("buyer@shop.co");
    // `to` is only a field of the message: delivery goes to the form's owner.
    expect(rows[0]?.data).toEqual({ message: "Order 1042 shipped", to: "someone-else@else.co" });
    expect(rows[1]?.meta.special._replyto).toBe("lead@cafe.co");
    expect(rows[1]?.data).toEqual({ message: "Shift report" });
    // `_replyto` itself wins, and the alias stays an ordinary field.
    expect(rows[2]?.meta.special._replyto).toBe("first@cafe.co");
    expect(rows[2]?.data).toEqual({ message: "Both", reply_to: "second@cafe.co" });

    const bad = await postJson(form.id, { message: "x", replyTo: "not an address" });
    expect(bad.status).toBe(422);
    expect(await bad.json()).toMatchObject({ ok: false, errors: [{ field: "replyTo", code: "invalid_email" }] });
  });

  it("treats a blank _replyto as not sent", async () => {
    const form = await createForm();
    await postJson(form.id, { message: "Alias", _replyto: "", replyTo: "lead@cafe.co" });
    await postJson(form.id, { message: "Spaces", _replyto: "  ", email: "sam@cafe.co" });
    await postJson(form.id, { message: "Blank alias", reply_to: " ", email: "sam@cafe.co" });
    const rows = (await listSubmissions(form.id)).sort((a, b) => a.id.localeCompare(b.id));

    expect(rows.map((row) => row.meta.special)).toEqual([{ _replyto: "lead@cafe.co" }, {}, {}]);
  });

  it("refuses _next redirects to other sites (no open redirect)", async () => {
    const form = await createForm();
    const res = await postForm(form.id, { email: "a@b.co", _next: "https://evil.example/phish" }, { origin: "https://mysite.com" });

    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/thanks");
  });

  it("uses the form's configured redirect URL", async () => {
    const form = await createForm({ redirectUrl: "https://owner.site/done" });
    const res = await postForm(form.id, { email: "a@b.co" });
    expect(res.headers.get("location")).toBe("https://owner.site/done");
  });

  it("returns 404 for unknown forms", async () => {
    const res = await postJson("zzzzzzzzzz", { a: "b" });
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "form_not_found" } });
  });

  it("renders an HTML error page for browser posts", async () => {
    const res = await postForm("zzzzzzzzzz", { a: "b" });
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await res.text()).toContain("doesn&#39;t exist");
  });

  it("answers JSON to a caller that doesn't ask for HTML, as curl and server code don't", async () => {
    const form = await createForm();
    for (const accept of ["*/*", ""]) {
      const res = await postForm(form.id, { message: "From curl" }, { accept, "user-agent": "curl/8.7.1" });
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
      expect(await res.json()).toMatchObject({ ok: true, id: expect.any(String) });
    }
    // `_next` comes back as a field to follow, not a redirect.
    const next = await postForm(form.id, { message: "hi", _next: "https://mysite.com/thanks" }, { accept: "*/*", origin: "https://mysite.com" });
    expect(await next.json()).toMatchObject({ ok: true, next: "https://mysite.com/thanks" });

    const missing = await postForm("zzzzzzzzzz", { a: "b" }, { accept: "*/*" });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ ok: false, error: { code: "form_not_found" } });
  });

  it("tells a curl post to a waiting email endpoint that it waits, with a status link", async () => {
    const res = await postForm("curl-owner@gmail.com", { message: "Test from the assistant" }, { accept: "*/*", "user-agent": "curl/8.7.1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, pending: "confirmation", status_url: expect.stringContaining("/f/status/") });
  });

  it("rejects disabled and paused forms", async () => {
    const disabled = await createForm({ status: "disabled" });
    const paused = await createForm({ status: "paused" });
    expect((await postJson(disabled.id, { a: "b" })).status).toBe(410);
    expect((await postJson(paused.id, { a: "b" })).status).toBe(423);
  });

  it("enforces allowed origins", async () => {
    const form = await createForm({ allowedOrigins: ["mysite.com"] });

    expect((await postJson(form.id, { a: "b" }, { origin: "https://www.mysite.com" })).status).toBe(200);
    expect((await postJson(form.id, { a: "b" }, { origin: "https://notmysite.com" })).status).toBe(403);
    expect((await postJson(form.id, { a: "b" })).status).toBe(403);
    expect(await listSubmissions(form.id)).toHaveLength(1);
  });

  it("always accepts posts from a local dev server, even with an allowlist", async () => {
    const form = await createForm({ allowedOrigins: ["mysite.com"] });
    for (const origin of ["http://localhost:5173", "http://127.0.0.1:8080", "http://[::1]:3000", "http://app.localhost:4321"]) {
      expect((await postJson(form.id, { a: "b" }, { origin })).status, origin).toBe(200);
    }
    // Lookalikes are not local.
    expect((await postJson(form.id, { a: "b" }, { origin: "http://localhost.evil.com" })).status).toBe(403);
    expect((await postJson(form.id, { a: "b" }, { origin: "http://127.0.0.1.evil.com" })).status).toBe(403);

    const preflight = await SELF.fetch(`https://sendm8.test/f/${form.id}`, { method: "OPTIONS", headers: { origin: "http://localhost:5173" } });
    expect(preflight.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
  });

  it("follows a local _next only from a local page, so a public form can't redirect to localhost", async () => {
    const form = await createForm({ allowedOrigins: ["mysite.com"] });
    const local = await postForm(form.id, { email: "a@b.co", _next: "http://localhost:5173/thanks" }, { origin: "http://localhost:5173" });
    expect(local.headers.get("location")).toBe("http://localhost:5173/thanks");

    const fromPublic = await postForm(form.id, { email: "a@b.co", _next: "http://localhost:5173/thanks" }, { origin: "https://mysite.com" });
    expect(fromPublic.headers.get("location")).not.toContain("localhost");
  });

  it("answers the CORS preflight with the form's own allowlist", async () => {
    const form = await createForm({ allowedOrigins: ["mysite.com"] });
    const preflight = (origin: string) =>
      SELF.fetch(`https://sendm8.test/f/${form.id}`, { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST" } });

    const allowed = await preflight("https://mysite.com");
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get("access-control-allow-origin")).toBe("https://mysite.com");

    // Promising a blocked origin here would let the browser send a POST we then refuse.
    const blocked = await preflight("https://evil.com");
    expect(blocked.status).toBe(204);
    expect(blocked.headers.get("access-control-allow-origin")).toBeNull();

    const open = await createForm({ allowedOrigins: [] });
    const anywhere = await SELF.fetch(`https://sendm8.test/f/${open.id}`, { method: "OPTIONS", headers: { origin: "https://anything.test" } });
    expect(anywhere.headers.get("access-control-allow-origin")).toBe("https://anything.test");
  });

  it("silently drops honeypot submissions without storing them", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { email: "bot@spam.co", _gotcha: "gotcha" });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
    expect(await listSubmissions(form.id)).toHaveLength(0);
  });

  it("honours a custom honeypot field name", async () => {
    const form = await createForm({ settings: { honeypotField: "website" } });
    await postJson(form.id, { email: "human@site.co", website: "" });
    await postJson(form.id, { email: "bot@spam.co", website: "http://spam" });

    const rows = await listSubmissions(form.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.data).toEqual({ email: "human@site.co" });
  });

  it("holds submissions from forms that look like phishing", async () => {
    const form = await createForm();
    await postJson(form.id, { username: "victim", password: "hunter2" });
    const [row] = await listSubmissions(form.id);
    expect(row?.status).toBe("held");
    expect(row?.meta.spamReasons).toEqual(["sensitive_field:password"]);
  });

  it("stores obvious spam as spam", async () => {
    const form = await createForm();
    await postJson(form.id, {
      message: "Best SEO services and backlinks! http://a.co http://b.co http://c.co [url=http://d.co]casino[/url]",
    });
    const [row] = await listSubmissions(form.id);
    expect(row?.status).toBe("spam");
    expect(row?.spamScore).toBeGreaterThanOrEqual(0.8);
  });

  it("passes the browser signals through, so a scripted post is nudged and a real one isn't", async () => {
    const form = await createForm();
    const browser = {
      referer: "https://yourstudio.com/contact",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15",
    };
    await postJson(form.id, { email: "alex@moreno.dev", message: "Are you free in October?" }, browser);
    await postJson(form.id, { email: "alex@moreno.dev", message: "Are you free in October?" }, { "user-agent": "WindowsPowerShell/5.1.26100.9444" });

    // Insertion order: the browser post, then the scripted one.
    const [real, scripted] = await listSubmissions(form.id);
    expect(real).toMatchObject({ status: "ok", spamScore: 0 });
    expect(real?.meta.spamReasons).toEqual([]);
    expect(scripted).toMatchObject({ status: "ok", spamScore: 0.15 });
    expect(scripted?.meta.spamReasons).toEqual(["no_browser"]);
  });

  it("skips the no-browser sign for a form whose owner says their server posts to it, in an account only", async () => {
    const script = { "user-agent": "node" };
    const claimed = await createForm({ settings: { serverPosts: true } });
    await postJson(claimed.id, { event: "order.created", order: "1042" }, script);
    expect((await listSubmissions(claimed.id))[0]?.meta.spamReasons).toEqual([]);

    // A form outside an account can't be given the setting; one that has it anyway is ignored.
    const unclaimed = await createForm({ userId: null, ownerEmail: "ops@cafe.co", status: "active", settings: { serverPosts: true } });
    await postJson(unclaimed.id, { event: "order.created", order: "1043" }, script);
    expect((await listSubmissions(unclaimed.id))[0]?.meta.spamReasons).toEqual(["no_browser"]);
  });

  it("does not flag an ordinary message with a link", async () => {
    const form = await createForm();
    await postJson(form.id, { message: "Hey! Loved your post at https://blog.site/post. Want to collaborate?" });
    const [row] = await listSubmissions(form.id);
    expect(row?.status).toBe("ok");
  });

  it("enforces the monthly quota", async () => {
    const form = await createForm();
    await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: dayKey(Date.now()), submissions: 1000 });

    const res = await postJson(form.id, { a: "b" });
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: { code: "quota_exceeded" } });
  });

  it("counts submissions towards usage", async () => {
    const form = await createForm();
    await postJson(form.id, { a: "1" });
    await postJson(form.id, { a: "2" });
    const rows = await db().select().from(usageDaily).all();
    expect(rows.find((r) => r.scopeId === form.id)?.submissions).toBe(2);
  });

  it("rejects oversized bodies and fields", async () => {
    const form = await createForm();
    expect((await postJson(form.id, { message: "x".repeat(70 * 1024) })).status).toBe(413);
    expect((await postJson(form.id, { message: "x".repeat(11 * 1024) })).status).toBe(413);
    expect(await listSubmissions(form.id)).toHaveLength(0);
  });

  it("names the field that was too large", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { message: "x".repeat(11 * 1024) });
    expect(await res.json()).toMatchObject({
      ok: false,
      error: { code: "field_too_large" },
      errors: [{ field: "message", code: "field_too_large", message: expect.stringContaining('"message" is too long') }],
    });
  });

  it("rejects an email field that isn't an email, per field, without storing it", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { email: "not-an-email", _replyto: "also bad", message: "hi" });

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "invalid_fields", message: "Enter a valid email address." },
      errors: [
        { field: "email", code: "invalid_email", message: "Enter a valid email address." },
        { field: "_replyto", code: "invalid_email", message: "Enter a valid email address." },
      ],
    });
    expect(await listSubmissions(form.id)).toHaveLength(0);
  });

  it("checks every value of a repeated email field, and leaves empty ones to the form's own required", async () => {
    const form = await createForm();
    expect((await postJson(form.id, { email: ["a@b.co", "nope"] })).status).toBe(422);
    expect((await postJson(form.id, { email: "  ", message: "no email given" })).status).toBe(200);
    expect((await postJson(form.id, { email: " padded@site.co " })).status).toBe(200);
  });

  it("shows field errors on the HTML error page for browser posts", async () => {
    const form = await createForm();
    const res = await postForm(form.id, { email: "nope" }, { referer: "https://site.com/contact" });
    expect(res.status).toBe(422);
    const html = await res.text();
    expect(html).toContain("Enter a valid email address.");
    expect(html).toContain("https://site.com/contact");
  });

  it("still fakes success for a honeypot hit with a bad email, so bots learn nothing", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { email: "junk", _gotcha: "filled" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  it("rejects invalid JSON and too many fields", async () => {
    const form = await createForm();
    const bad = await SELF.fetch(`https://sendm8.test/f/${form.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: "{nope" });
    expect(bad.status).toBe(400);

    const many = Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`f${i}`, "v"]));
    expect((await postJson(form.id, many)).status).toBe(400);
  });

  it("answers CORS preflight", async () => {
    const res = await SELF.fetch("https://sendm8.test/f/abcdefghjk", { method: "OPTIONS", headers: { origin: "https://site.com" } });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-methods")).toContain("POST");
  });
});

describe("Tor", () => {
  // Cloudflare reports Tor exit nodes as the country "T1". The Dec 2026 subscription bombing came almost
  // entirely through Tor, and only two genuine submissions ever did.
  const viaTor = (formId: string, body: unknown, headers: Record<string, string> = {}) =>
    SELF.fetch(`https://sendm8.test/f/${formId}`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": "198.51.100.9", ...headers },
      body: JSON.stringify(body),
      cf: { country: "T1" },
    });

  it("refuses submissions by form ID, by email endpoint, new or existing, and stores nothing", async () => {
    const form = await createForm();
    const existing = await createForm({ userId: null, ownerEmail: `tor-existing${Date.now()}@sendm8-tor.dev`, status: "pending_confirmation" });
    const fresh = `tor-new${Date.now()}@sendm8-tor.dev`;
    for (const endpoint of [form.id, existing.ownerEmail!, existing.id, fresh]) {
      const res = await viaTor(endpoint, { message: "hello" });
      expect(res.status, endpoint).toBe(403);
      const body = await res.json<{ ok: false; error: { code: string; message: string } }>();
      expect(body.error.code).toBe("tor_not_allowed");
      expect(body.error.message).toContain("Tor");
    }
    expect(await listSubmissions(form.id)).toHaveLength(0);
    expect(await listSubmissions(existing.id)).toHaveLength(0);
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, fresh)).get()).toBeUndefined();
  });

  it("shows a plain page to browsers, in their language", async () => {
    const form = await createForm();
    const res = await SELF.fetch(`https://sendm8.test/f/${form.id}`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", "accept-language": "fr" },
      body: new URLSearchParams({ message: "bonjour" }),
      cf: { country: "T1" },
    });
    expect(res.status).toBe(403);
    expect(await res.text()).toContain(escapeHtml(messagesFor("fr").visitor.tor_not_allowed));
  });

  it("still takes submissions from everywhere else", async () => {
    const form = await createForm();
    const res = await SELF.fetch(`https://sendm8.test/f/${form.id}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ message: "hello" }),
      cf: { country: "DE" },
    });
    expect(res.status).toBe(200);
    expect((await listSubmissions(form.id))[0]?.meta.country).toBe("DE");
  });
});

describe("ipNetwork", () => {
  it("keeps IPv4 and turns IPv6 into its /64", () => {
    expect(ipNetwork("203.0.113.7")).toBe("203.0.113.7");
    expect(ipNetwork("::ffff:203.0.113.7")).toBe("::ffff:203.0.113.7");
    expect(ipNetwork("2001:DB8:0077:0001:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:77:1::/64");
    expect(ipNetwork("2001:db8:77:1::5")).toBe("2001:db8:77:1::/64");
    expect(ipNetwork("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(ipNetwork("::1")).toBe("0:0:0:0::/64");
    expect(ipNetwork("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
    expect(ipNetwork("not:an::ip::at:all")).toBe("not:an::ip::at:all");
  });
});
