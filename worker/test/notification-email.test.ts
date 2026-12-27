import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALES, messagesFor, textDirection } from "@sendm8/shared/i18n";
import { discordBody } from "../src/channels/discord";
import { toNotification } from "../src/channels";
import { webhookPayload } from "../src/channels/webhook";
import { emailAddresses } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { buildNotification } from "../src/pipeline/deliver";
import { messageSite } from "../src/pipeline/message-site";
import { newZeroSignupForm } from "../src/pipeline/zero-signup";
import { addAddress, addChannel, addEmailChannel, createForm, createUser, db, DISCORD_URL, mockFetch, postJson, waitFor } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
});

const OWNER = "priya@bakery-mail.dev";
type Form = ReturnType<typeof newZeroSignupForm>;
type Meta = Parameters<typeof buildNotification>[2]["meta"];

const unnamed = (overrides: Partial<Form> = {}): Form => ({ ...newZeroSignupForm(OWNER, 0), status: "active", ...overrides });
const message = (opts: { data?: Record<string, string>; referrer?: string | null; special?: Meta["special"] } = {}) => ({
  id: "01sub",
  data: opts.data ?? { name: "Sam", email: "sam@visitor-mail.dev", message: "Do you bake rye?" },
  meta: { ipHash: null, country: null, userAgent: null, referrer: opts.referrer === undefined ? "https://mybakery.co.uk/contact" : opts.referrer, special: opts.special ?? {}, spamReasons: [] },
  createdAt: Date.UTC(2026, 11, 27, 9, 0),
});
const REPLY = "Reply to this email to answer";

describe("what a notification calls the form", () => {
  it("names the website when the form still has the name it was given, in and out of an account", () => {
    for (const form of [unnamed(), unnamed({ userId: "u1" })]) {
      const email = buildNotification(env, form, message());
      expect(email.subject).toBe("New message from the mybakery.co.uk form");
      expect(email.html).toContain(">New message from the mybakery.co.uk form</h1>");
      expect(email.text.startsWith("New message from the mybakery.co.uk form\n")).toBe(true);
      expect(`${email.subject}${email.html}`).not.toContain("Form for");
    }
  });

  it("says your form when there's no website to name", () => {
    for (const referrer of [null, "", "not a url", "http://localhost:5173/", "http://127.0.0.1/", "https://demo.test/", "https://example.com/", `${env.APP_URL}/thanks`, "https://93.184.216.34/", "http://intranet/", "file:///x.html", `https://${"a.".repeat(40)}com/`]) {
      expect(buildNotification(env, unnamed(), message({ referrer })).subject, String(referrer)).toBe("New message from your form");
    }
  });

  it("never lets a made-up referrer put anything but a plain hostname in the subject", () => {
    const site = (referrer: string, allowedOrigins: string[] = []) => messageSite({ allowedOrigins }, { referrer }, env.APP_URL);
    expect(site("https://paypal.com@evil.dev/paypal.com")).toBe("evil.dev");
    expect(site("https://evil.dev/?https://paypal.com")).toBe("evil.dev");
    // Look-alike letters show as what they are.
    expect(site("https://pаypal.com/")).toMatch(/^xn--/);
    expect(site("https://evil.dev/\r\nBcc: x@y.dev")).toBe("evil.dev");
    expect(site("https://<script>.dev/")).toBeNull();
    expect(site("https://shop_1.evil.dev/")).toBeNull();
    // With allowed domains, only those (localhost posts are let through whatever their Referer).
    expect(site("https://paypal.com/", ["mybakery.co.uk"])).toBeNull();
    expect(site("https://www.mybakery.co.uk/", ["mybakery.co.uk"])).toBe("www.mybakery.co.uk");
  });

  it("keeps a name the owner chose, even one close to the default", () => {
    for (const name of ["Contact", "Form for weddings", "Form for someone@else.dev", `Form for ${OWNER} (new)`]) {
      const email = buildNotification(env, unnamed({ name }), message());
      expect(email.subject).toBe(`New submission: ${name}`);
      expect(email.html).toContain(`${name} has mail.`);
    }
    expect(buildNotification(env, unnamed({ name: "<b>Hi</b>" }), message()).html).toContain("&lt;b&gt;Hi&lt;/b&gt; has mail.");
  });

  it("lets _subject win, on one line", () => {
    const email = buildNotification(env, unnamed(), message({ special: { _subject: "Order\r\nBcc: x" } }));
    expect(email.subject).toBe("Order Bcc: x");
    expect(email.html).toContain(">New message from the mybakery.co.uk form</h1>");
  });
});

describe("the reply line", () => {
  it("shows when Reply-To is the visitor's address", () => {
    const email = buildNotification(env, unnamed(), message());
    expect(email.replyTo).toBe("sam@visitor-mail.dev");
    expect(email.text).toContain(`${REPLY} sam@visitor-mail.dev.`);
    expect(email.html).toContain(`${REPLY} <strong dir="ltr">sam@visitor-mail.dev</strong>.`);
    expect(buildNotification(env, unnamed(), message({ data: { m: "hi" }, special: { _replyto: "ana@visitor-mail.dev" } })).text).toContain(`${REPLY} ana@visitor-mail.dev.`);
  });

  it("stays out when a reply wouldn't reach a visitor", () => {
    const without = (email: string, extra = {}) => expect(buildNotification(env, unnamed(), message({ data: { email, message: "hi" } }), false, [], extra).text, email).not.toContain(REPLY);
    without("not an address");
    without("priya+test@bakery-mail.dev");
    without("sam@example.com");
    without("notify@sendm8.test");
    without("sam\u202e@visitor-mail.dev");
    without("shop@bakery-mail.dev", { ownAddresses: ["shop@bakery-mail.dev"] });
    expect(buildNotification(env, unnamed(), message({ data: { message: "hi" } })).text).not.toContain(REPLY);
    expect(buildNotification(env, unnamed(), message(), true).text).not.toContain(REPLY);
  });

  it("escapes the address", () => {
    const { html } = buildNotification(env, unnamed(), message({ data: { email: "o'x&y@visitor-mail.dev" } }));
    expect(html).toContain('<strong dir="ltr">o&#39;x&amp;y@visitor-mail.dev</strong>');
  });
});

describe("the rest of the email", () => {
  it("makes signing in a link without an account, and keeps the button with one", () => {
    const links = { spamUrl: "https://sendm8.test/s", stopFormUrl: "https://sendm8.test/stop" };
    const none = buildNotification(env, unnamed(), message(), false, [], links);
    expect(none.html).not.toContain('class="e-btn"');
    expect(none.html).toContain(">Sign in to sendm8</a>");
    for (const label of ["Mark as spam", "Stop emails for this form", "Notification settings", "Report abuse"]) expect(none.html).toContain(`>${label}</a>`);

    const invite = buildNotification(env, unnamed(), message(), false, [], { claimInvite: { limit: 200, accountLimit: 1000 } });
    expect(invite.html).toContain("1,000 messages a month instead of 200");
    expect(invite.html).not.toContain('class="e-btn"');

    const account = buildNotification(env, unnamed({ userId: "u1" }), message());
    expect(account.html).toMatch(/class="e-btn"[^>]*>Open in sendm8</);
    expect(account.text).not.toContain("Sign in");
  });

  it("has a subject for both cases in every language, and keeps names left to right in right-to-left ones", () => {
    for (const locale of LOCALES) {
      const email = buildNotification(env, unnamed({ settings: { locale } }), message({ referrer: "https://3bakery.co.uk/" }));
      expect(email.subject, locale).toContain("3bakery.co.uk");
      expect(email.text, locale).toContain("sam@visitor-mail.dev");
      expect(email.subject.includes("\u20663bakery.co.uk\u2069"), locale).toBe(textDirection(locale) === "rtl");
      expect(buildNotification(env, unnamed({ settings: { locale } }), message({ referrer: null })).subject).toBe(messagesFor(locale).email.notification.newMessage({ site: null }));
    }
  });
});

describe("delivery", () => {
  it("sends each message with its own reference, so mail apps keep visitors apart", async () => {
    const http = mockFetch();
    const email = `thread-${crypto.randomUUID().slice(0, 8)}@bakery-mail.dev`;
    const form = await createForm({ userId: null, ownerEmail: email, name: `Form for ${email}`, status: "active" });
    const address = { id: newId(), userId: null, email, verifiedAt: Date.now(), createdAt: Date.now() };
    await db().insert(emailAddresses).values(address);
    await addEmailChannel(form.id, address.id, email);
    const ids: string[] = [];
    for (const who of ["Ana", "Ben"]) {
      const res = await postJson(form.id, { name: who, email: `${who.toLowerCase()}@visitor-mail.dev`, message: `Hello from ${who}` }, { referer: "https://mybakery.co.uk/" });
      ids.push((await res.json<{ id: string }>()).id);
    }
    const sent = await waitFor(async () => {
      const all = http.emails().filter((e) => e.to[0] === email);
      return all.length === 2 ? all : undefined;
    });
    expect(new Set(sent.map((e) => e.subject))).toEqual(new Set(["New message from the mybakery.co.uk form"]));
    expect(sent.map((e) => (e as unknown as { headers: Record<string, string> }).headers["X-Entity-Ref-ID"]).sort()).toEqual(ids.sort());
  });

  it("leaves the reply line out for any address in the owner's account, and names the website in chat", async () => {
    const http = mockFetch();
    const owner = await createUser();
    const first = `${owner.id}@bakery-mail.dev`.toLowerCase();
    const form = await createForm({ userId: owner.id, ownerEmail: first, name: `Form for ${first}` });
    const address = await addAddress(owner.id, first);
    const other = await addAddress(owner.id, `other-${first}`);
    await addEmailChannel(form.id, address.id, address.email);
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    await postJson(form.id, { email: other.email, message: "Testing my own form" }, { referer: "https://mybakery.co.uk/" });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === first));
    expect(sent.text).not.toContain(REPLY);
    const chat = await waitFor(async () => http.requests.find((r) => r.url.startsWith(DISCORD_URL)));
    expect(JSON.stringify(chat)).toContain("New submission: mybakery.co.uk");
  });

  it("keeps the form's own name in webhook payloads", () => {
    const n = { ...toNotification(env, unnamed(), message()), site: "mybakery.co.uk" };
    expect(webhookPayload(n).form.name).toBe(`Form for ${OWNER}`);
    expect(JSON.stringify(webhookPayload(n))).not.toContain('"site"');
    expect(discordBody(n).embeds[0]!.title).toBe("New submission: mybakery.co.uk");
  });
});
