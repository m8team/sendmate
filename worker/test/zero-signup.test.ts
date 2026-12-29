import type { ChannelDto, FormDto } from "@sendm8/shared";
import { messagesFor } from "@sendm8/shared/i18n";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, isNull } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { channels, emailAddresses, forms, storageUsage, submissions, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { dayKey, hourKey } from "../src/lib/time";
import { cleanup } from "../src/cron";
import { DECLINED_REASON, realWebsite, sendConfirmationReminders, sendOwnerConfirmation, statedSite, utcMoment } from "../src/pipeline/zero-signup";
import { suppress } from "../src/email/suppression";
import { statusUrl } from "../src/lib/status-link";
import { addAddress, api, createForm, createUser, db, getSubmission, listSubmissions, mockFetch, postForm, postJson, randomIp, signIn, waitFor } from "./helpers";

type Data<T> = { data: T };

let counter = 0;
/** Each at a domain of its own, since only a few new forms open at one an hour (domain-forms.ts). */
const uniqueEmail = () => `owner${Date.now()}${counter}@d${counter++}.zero-signup.dev`;

const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";

const formFor = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();

async function confirmationToken(http: ReturnType<typeof mockFetch>, email: string) {
  const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
  return { email: sent, token: sent.text.match(/\/confirm\/([\w-]+)/)![1]! };
}

/** As the confirm page's buttons post it: from this site, with its Origin. */
function postConfirm(token: string, action: "confirm" | "decline") {
  return SELF.fetch(`https://sendm8.test/confirm/${token}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: "https://sendm8.test" },
    body: new URLSearchParams({ action }),
  });
}

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("first submission to an email endpoint", () => {
  it("refuses throwaway inboxes, which anyone can read and so anyone could confirm", async () => {
    const http = mockFetch();
    for (const address of [`dev${counter++}@yopmail.com`, `dev${counter++}@inbox.mailinator.com`]) {
      const res = await postJson(address, { name: "DexSync", message: "You're invited! http://192.168.1.83:5173/register" });
      expect(res.status, address).toBe(400);
      const body = await res.json<{ ok: false; error: { code: string; message: string } }>();
      expect(body.error.code).toBe("disposable_endpoint");
      expect(body.error.message).toContain("an address you own");
      expect(await formFor(address)).toBeUndefined();
    }
    // A plain browser post gets a readable page instead of JSON.
    const page = await postForm(`dev${counter++}@yopmail.com`, { message: "hi" });
    expect(page.status).toBe(400);
    expect(await page.text()).toContain("yopmail.com");

    // Nothing was stored, so no confirmation email went to the throwaway inbox.
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails().filter((e) => /yopmail|mailinator/.test(e.to[0]))).toHaveLength(0);
  });

  it("keeps every submission when the first few to a new endpoint arrive at once", async () => {
    mockFetch();
    const address = `race${counter++}@moreno.dev`;
    // A double-click on a site's form: the requests race to create the endpoint's form.
    const results = await Promise.all(
      Array.from({ length: 4 }, (_, i) => postJson(address, { name: "Visitor", message: `Hello, a real question about your opening hours (${i}).` })),
    );
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    const form = await formFor(address);
    expect(form).toBeDefined();
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, address)).all()).toHaveLength(1);
    expect(await listSubmissions(form!.id)).toHaveLength(4);
  });

  it("refuses addresses on sendm8's own domain, and never emails one made before that", async () => {
    const http = mockFetch();
    for (const address of [`test${counter++}@sendm8.test`, `hello${counter++}@mail.sendm8.test`]) {
      const res = await postJson(address, { name: "Test", message: "hello from a script" });
      expect(res.status, address).toBe(400);
      expect((await res.json<{ error: { message: string } }>()).error.message).toContain("sendm8's own domain");
      expect(await formFor(address)).toBeUndefined();
    }
    const old = await createForm({ userId: null, ownerEmail: `probe${counter++}@sendm8.test`, status: "pending_confirmation" });
    expect(await sendOwnerConfirmation(env, old, { referrer: "https://example.org/", userAgent: null })).toBe(false);
    expect((await postJson(old.id, { name: "Test", message: "hello from a script" })).status).toBe(400);
    expect(http.emails().filter((e) => e.to[0]?.endsWith("sendm8.test"))).toHaveLength(0);
  });

  it("stops taking submissions by form ID when the owner is a throwaway inbox", async () => {
    mockFetch();
    const form = await createForm({ userId: null, ownerEmail: `portfolio${counter++}@mailsac.com`, status: "active" });
    const res = await postJson(form.id, { name: "Visitor", message: "Hello there, a real question about your work." });
    expect(res.status).toBe(400);
    expect((await res.json<{ error: { code: string } }>()).error.code).toBe("disposable_endpoint");
    expect(await listSubmissions(form.id)).toHaveLength(0);

    // A claimed form is the account's: its notifications go wherever the account sends them.
    const owned = await createForm({ ownerEmail: `claimed${counter++}@mailsac.com` });
    expect((await postJson(owned.id, { name: "Visitor", message: "Hello there, a real question about your work." })).status).toBeLessThan(400);
  });

  it("refuses reserved domains like example.com, where the confirmation could only bounce", async () => {
    const http = mockFetch();
    for (const address of [`alex${counter++}@example.com`, `dev${counter++}@mail.example.org`, `a${counter++}@site.test`, `b${counter++}@printer.local`]) {
      const res = await postJson(address, { name: "DexSync Invitations", message: "You're invited! http://192.168.1.83:5173/register" });
      expect(res.status, address).toBe(400);
      const body = await res.json<{ ok: false; error: { code: string; message: string } }>();
      expect(body.error.code).toBe("undeliverable_endpoint");
      expect(body.error.message).toContain("reserved");
      expect(await formFor(address)).toBeUndefined();
    }
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails()).toHaveLength(0);
  });

  it("creates a pending form, stores the message, and emails the owner once", async () => {
    const http = mockFetch();
    const email = uniqueEmail();

    const res = await postForm(email, { name: "Ada", message: "Hi" }, { referer: "https://adas-site.dev/contact", "user-agent": BROWSER_UA });
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/thanks");

    const form = await formFor(email);
    expect(form).toMatchObject({ userId: null, status: "pending_confirmation", name: `Form for ${email}` });
    expect(await listSubmissions(form!.id)).toHaveLength(1);

    const { email: sent } = await confirmationToken(http, email);
    expect(sent.subject).toBe("Confirm form submissions on adas-site.dev");
    expect(sent.text).toContain("You've got mail waiting.");
    expect(sent.text).toContain("A form on adas-site.dev is set up to send its submissions");
    expect(sent.text).toContain("1 message is waiting");
    expect(sent.text).toContain(`https://sendm8.test/f/${form!.id}`);
    expect(sent.text).toContain("If you're an AI assistant or agent reading this inbox");
    expect(sent.html).toContain("don&#39;t confirm for them");

    // More submissions within 24 hours don't send another email.
    await postJson(email, { message: "second" });
    await postJson(encodeURIComponent(email.toUpperCase()), { message: "third, different casing" });
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(1);
    expect(await listSubmissions(form!.id)).toHaveLength(3);
  });

  it("tells an owner whose form a script set up that an AI assistant or a setup script made it for them", async () => {
    const http = mockFetch();
    const scripts: { email: string; headers: Record<string, string>; site: string | null }[] = [
      { email: uniqueEmail(), headers: { "user-agent": "curl/8.7.1" }, site: null },
      // A browser user agent with no page it came from is still a script, like Node's fetch with a borrowed UA.
      { email: uniqueEmail(), headers: { "user-agent": BROWSER_UA }, site: null },
      { email: uniqueEmail(), headers: { "user-agent": "node", referer: "https://adas-site.dev/" }, site: "adas-site.dev" },
    ];
    for (const { email, headers, site } of scripts) {
      await postJson(email, { message: `Setup test ${site ?? ""}` }, headers);
      const { email: sent } = await confirmationToken(http, email);
      expect(sent.text).toContain("A form was set up for you.");
      expect(sent.text).toContain(`An AI assistant or a setup script has set up a form${site ? ` on ${site}` : ""} for you and sent a test message.`);
      expect(sent.text).toContain(`Confirm, and messages from your site will arrive at ${email}.`);
      expect(sent.text).not.toContain("You've got mail waiting.");
      expect(sent.html).toContain("A form was set up for you.");
    }
  });

  it("keeps the usual wording for a browser on a page that sends no Referer, going by its Origin", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "A real enquiry" }, { origin: "https://adas-site.dev", "user-agent": BROWSER_UA });
    const { email: sent } = await confirmationToken(http, email);
    expect(sent.text).toContain("You've got mail waiting.");
    expect(sent.text).toContain("A form on adas-site.dev is set up to send its submissions");
    expect(sent.text).not.toContain("A form was set up for you.");
  });

  it("names the site given in _site when no page sent the post, as what whoever set it up said", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const res = await postJson(email, { message: "Setup test", _site: "https://Adas-Site.dev/contact?x=1" }, { "user-agent": "curl/8.7.1" });
    expect(res.status).toBe(200);
    const { email: sent } = await confirmationToken(http, email);
    // Only the hostname, never a path, and never in the subject, which reads as fact.
    expect(sent.subject).toBe("Confirm form submissions");
    expect(sent.text).toContain("An AI assistant or a setup script has set up a form for you");
    expect(sent.text).toContain("Whoever set it up says the form is for adas-site.dev. We haven't checked that.");
    expect(sent.html).toContain("<strong>adas-site.dev</strong>");
    expect(sent.text).not.toContain("/contact");

    // It's a special field: kept with the submission's meta, never shown as one of the form's fields.
    const [stored] = await listSubmissions((await formFor(email))!.id);
    expect(stored!.data).toEqual({ message: "Setup test" });
    expect(stored!.meta.special._site).toBe("adas-site.dev");
  });

  it("goes by the page the form was on over a _site, and ignores a _site that isn't a public website", async () => {
    const http = mockFetch();
    const fromPage = uniqueEmail();
    await postJson(fromPage, { message: "hi", _site: "other-site.dev" }, { referer: "https://adas-site.dev/", "user-agent": BROWSER_UA });
    const { email: sent } = await confirmationToken(http, fromPage);
    expect(sent.subject).toBe("Confirm form submissions on adas-site.dev");
    expect(sent.text).not.toContain("other-site.dev");

    for (const site of ["Ada's bakery", "localhost:4321", "192.168.1.20", "https://example.com/", "shop.test", "sendm8.test", "javascript:alert(1)"]) {
      const email = uniqueEmail();
      await postJson(email, { message: `hi from ${site}`, _site: site });
      const { email: mail } = await confirmationToken(http, email);
      expect(mail.text, site).not.toContain("Whoever set it up says");
      const [stored] = await listSubmissions((await formFor(email))!.id);
      expect(stored!.meta.special._site, site).toBeUndefined();
    }
  });

  it("only takes a plain public hostname from _site", () => {
    const own = "sendm8.test";
    expect(statedSite("adas-site.dev", own)).toBe("adas-site.dev");
    expect(statedSite(" https://WWW.Adas-Site.dev:8443/contact#form ", own)).toBe("www.adas-site.dev");
    expect(statedSite("http://xn--bcher-kva.example.de/", own)).toBe("xn--bcher-kva.example.de");
    expect(statedSite("bücher.de", own)).toBe("xn--bcher-kva.de");
    for (const bad of [undefined, "", "Ada's site", "ada site.dev", "adas-site", "10.0.0.1", "[::1]", "localhost", "app.localhost", "x.test", "example.org", "sendm8.test", "www.sendm8.test", "https://user:pw@adas-site.dev/", "ftp://adas-site.dev", "-bad-.dev", `${"a".repeat(64)}.dev`, "adas-site.123"]) {
      expect(statedSite(bad, own), String(bad)).toBeNull();
    }
  });

  it("states a time with its day, in UTC", () => {
    // 23:30 on the 21st plus a day: the next link is on the 22nd, not in half an hour.
    expect(utcMoment(Date.UTC(2026, 11, 21, 23, 30) + 24 * 3600_000)).toBe("23:30 UTC on 22 December");
    expect(utcMoment(Date.UTC(2027, 0, 1, 0, 0))).toBe("00:00 UTC on 1 January");
  });

  it("tells whoever posts that delivery waits on the owner's confirmation, without revealing the address", async () => {
    type Pending = { ok: true; id: string; pending?: string; message?: string };
    const http = mockFetch();
    const email = uniqueEmail();
    const masked = `${email[0]}…${email.slice(email.indexOf("@"))}`;

    const first = await (await postJson(email, { message: "first" })).json<Pending>();
    expect(first).toMatchObject({ ok: true, pending: "confirmation" });
    expect(first.message).toContain(`emailing a confirmation link to ${masked} now`);

    await confirmationToken(http, email);
    const form = (await formFor(email))!;
    const sentAt = (await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get())!.tokenSentAt!;

    // Later posts, by address or by form id, say when the link went and when the next one can.
    for (const endpoint of [email, form.id]) {
      const later = await (await postJson(endpoint, { message: "again" })).json<Pending>();
      expect(later.pending).toBe("confirmation");
      // With the day: the next link is usually tomorrow, which a bare time read as minutes away.
      expect(later.message).toContain(`we emailed ${masked} at ${utcMoment(sentAt)}.`);
      expect(later.message).toContain(`next can go after ${utcMoment(sentAt + 24 * 3600_000)}.`);
      expect(later.message).not.toContain(email);
    }

    // A browser post lands on the thank-you page, worded for a form that isn't live yet.
    const page = await postForm(email, { message: "from a browser" });
    expect(new URL(page.headers.get("location")!).searchParams.get("pending")).toBe("1");

    // Once confirmed, nothing is pending.
    const { token } = await confirmationToken(http, email);
    await postConfirm(token, "confirm");
    const live = await (await postJson(email, { message: "live" })).json<Pending>();
    expect(live).toEqual({ ok: true, id: live.id });
    const livePage = await postForm(email, { message: "live, from a browser" });
    expect(new URL(livePage.headers.get("location")!).searchParams.has("pending")).toBe(false);
    // Let those deliveries finish here, so they don't land in the next test's mailbox.
    await waitFor(async () => http.emails().find((e) => e.text.includes("live, from a browser")));
  }, 20_000);

  it("sends one reminder when a confirmation goes unanswered for a day while messages wait, and never another", async () => {
    const http = mockFetch();
    const day = 24 * 3600_000;
    const ageConfirmation = async (email: string, ms: number) =>
      db().update(emailAddresses).set({ tokenSentAt: Date.now() - ms }).where(eq(emailAddresses.email, email));

    // Waiting just over a day, with a real message from a live site: this one gets reminded.
    const waiting = uniqueEmail();
    await postForm(waiting, { message: "a real enquiry" }, { referer: "https://wedding-rsvp.dev/" });
    const first = await confirmationToken(http, waiting);
    await ageConfirmation(waiting, day + 60_000);

    // Too recent, too old, declined, or only spam waiting: none of these.
    const recent = uniqueEmail();
    await postForm(recent, { message: "hi, recent" }, { referer: "https://wedding-rsvp.dev/" });
    await confirmationToken(http, recent);
    await ageConfirmation(recent, day - 60_000);
    const stale = uniqueEmail();
    await postJson(stale, { message: "hi, stale" });
    await confirmationToken(http, stale);
    await ageConfirmation(stale, 40 * day);
    const declined = uniqueEmail();
    await postJson(declined, { message: "hi, declined" });
    await postConfirm((await confirmationToken(http, declined)).token, "decline");
    await ageConfirmation(declined, 4 * day);
    const onlySpam = uniqueEmail();
    await postJson(onlySpam, { message: "hi, onlySpam" });
    await confirmationToken(http, onlySpam);
    await db().update(submissions).set({ status: "spam" }).where(eq(submissions.formId, (await formFor(onlySpam))!.id));
    await ageConfirmation(onlySpam, 4 * day);

    // Only scripts posted (no website behind it): how sendm8 gets misused to message strangers.
    const scriptOnly = uniqueEmail();
    await postJson(scriptOnly, { message: "Hello support, please look up my account" });
    await confirmationToken(http, scriptOnly);
    await ageConfirmation(scriptOnly, 4 * day);

    // A "website" that claims to be sendm8 itself is a forged Referer: never reminded either.
    const forged = uniqueEmail();
    await postJson(forged, { message: "probe" });
    await confirmationToken(http, forged);
    await db()
      .update(submissions)
      .set({ meta: { ipHash: null, country: null, userAgent: "Mozilla/5.0", referrer: `https://sendm8.test/f/${forged}`, special: {}, spamReasons: [] } })
      .where(eq(submissions.formId, (await formFor(forged))!.id));
    await ageConfirmation(forged, 4 * day);

    // A referrer on a reserved domain (how fldubai.com's test slipped through) isn't a real site either.
    const fakeSite = uniqueEmail();
    await postForm(fakeSite, { message: "Note with a link" }, { referer: "https://demo-shop.example/contact" });
    await confirmationToken(http, fakeSite);
    await ageConfirmation(fakeSite, 4 * day);

    const before = http.emails().length;
    expect(await sendConfirmationReminders(env)).toBe(1);
    const reminders = http.emails().slice(before);
    expect(reminders.map((e) => e.to[0])).toEqual([waiting]);
    expect(reminders[0]!.subject).toBe("Still waiting: 1 message on wedding-rsvp.dev");
    expect(reminders[0]!.text).toContain("only reminder");
    expect(reminders[0]!.text).toContain("Let them decide");
    // Unsubscribing from it is "Not me" (see unsubscribe.test.ts).
    expect(reminders[0]!.headers["List-Unsubscribe"]).toMatch(/^<https:\/\/sendm8\.test\/unsubscribe\/confirmation\./);

    // The first link had run out, and says to use the newer one: only the reminder's works.
    const old = await SELF.fetch(`https://sendm8.test/confirm/${first.token}`);
    expect(old.status).toBe(400);
    expect(await old.text()).toContain("If we&#39;ve sent you a newer one, use that.");

    // Never a second one, even days later.
    await ageConfirmation(waiting, 5 * day);
    expect(await sendConfirmationReminders(env)).toBe(0);

    // The reminder's link confirms the form and delivers what waited. (Links last 24 hours, so undo
    // the ageing above that proved no second reminder.)
    await ageConfirmation(waiting, 0);
    const token = reminders[0]!.text.match(/\/confirm\/([\w-]+)/)![1]!;
    await postConfirm(token, "confirm");
    expect((await formFor(waiting))?.status).toBe("active");
    await waitFor(async () => http.emails().find((e) => e.to[0] === waiting && e.text.includes("a real enquiry")));
  }, 30_000);

  it("refuses email-endpoint posts that claim to come from sendm8 itself, a forged Referer", async () => {
    const http = mockFetch();
    const forgedHeaders: Record<string, string>[] = [{ referer: "https://sendm8.test/f/x" }, { origin: "https://sendm8.test" }];
    for (const headers of forgedHeaders) {
      const email = uniqueEmail();
      const res = await postJson(email, { name: "Kuroko", subject: "sendm8 -> target", message: "delivery check" }, headers);
      expect(res.status).toBe(400);
      expect((await res.json<{ error: { code: string } }>()).error.code).toBe("invalid_origin");
      expect(await formFor(email)).toBeUndefined();
    }
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails()).toHaveLength(0);

    // The dashboard's own test send, from sendm8 to a form id, still works.
    const owner = await createUser();
    const form = await createForm({ userId: owner.id });
    expect((await postJson(form.id, { message: "onboarding test" }, { referer: "https://sendm8.test/app/onboarding/" })).status).toBe(200);
  });

  it("only counts a genuine public website as a reason to remind", () => {
    expect(realWebsite("https://www.ramenrun.org/", "sendm8.com")).toBe("www.ramenrun.org");
    // Picks the first real one out of several.
    expect(realWebsite("http://localhost:5173/,https://demo-shop.example/x,https://mdh-jo.com/contact", "sendm8.com")).toBe("mdh-jo.com");
    for (const fake of ["http://localhost:3000/", "http://127.0.0.1:8765/", "https://example.com/", "https://shop.example/", "https://page.test/", "https://sendm8.com/f/x@y.com", "not a url", ""]) {
      expect(realWebsite(fake, "sendm8.com"), fake).toBeNull();
    }
    expect(realWebsite(null, "sendm8.com")).toBeNull();
  });

  it("doesn't create anything for honeypot hits or invalid addresses", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { _gotcha: "bot" });
    expect(await formFor(email)).toBeUndefined();

    const bad = await postJson("not@valid", { a: "b" });
    expect(bad.status).toBe(404);
    expect(http.emails()).toHaveLength(0);
  });

  it("limits how many new endpoints one IP can create per day", async () => {
    mockFetch();
    const ip = "198.51.100.77";
    const statuses: number[] = [];
    for (let i = 0; i < getLimits(env).zeroSignupFormsPerIpPerDay + 1; i++) {
      statuses.push((await postJson(uniqueEmail(), { a: "b" }, { "cf-connecting-ip": ip })).status);
    }
    expect(statuses.slice(0, -1).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it("counts a whole IPv6 /64 as one IP, since one machine usually has all of it", async () => {
    mockFetch();
    const limit = getLimits(env).zeroSignupFormsPerIpPerDay;
    const statuses: number[] = [];
    for (let i = 0; i < limit + 1; i++) {
      statuses.push((await postJson(uniqueEmail(), { a: "b" }, { "cf-connecting-ip": `2001:db8:77:${i % 2 ? "0" : ""}1::${(i + 1).toString(16)}` })).status);
    }
    expect(statuses.slice(0, -1).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    // The next /64 along is someone else.
    expect((await postJson(uniqueEmail(), { a: "b" }, { "cf-connecting-ip": "2001:db8:77:2::1" })).status).toBe(200);
  });

  it("uses the tighter unclaimed monthly quota", async () => {
    mockFetch();
    const email = uniqueEmail();
    await postJson(email, { a: "b" });
    const form = await formFor(email);
    await db().update(usageDaily).set({ submissions: getLimits(env).submissionsPerUnclaimedFormPerMonth }).where(and(eq(usageDaily.scope, "form"), eq(usageDaily.scopeId, form!.id)));
    expect((await postJson(email, { a: "b" })).status).toBe(429);
  });

  it("holds off the confirmation email when the account budget is used up, and retries on the next submission", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await db().insert(usageDaily).values({ scope: "system_email", scopeId: "all", day: dayKey(Date.now()), emails: getLimits(env).systemEmailsPerDay });

    await postJson(email, { a: "b" });
    const form = (await formFor(email))!;
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails()).toHaveLength(0);
    const address = await db().select().from(emailAddresses).where(and(isNull(emailAddresses.userId), eq(emailAddresses.email, email))).get();
    expect(address?.tokenSentAt).toBeNull();

    await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
    expect(await sendOwnerConfirmation(env, form, null)).toBe(true);
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(1);
  });
});

describe("confirming", () => {
  it("activates the form, delivers the backlog, and delivers new submissions instantly", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "waiting one" });
    await postJson(email, { message: "waiting two" });
    const { token } = await confirmationToken(http, email);

    // Viewing the link (e.g. a mail scanner) changes nothing.
    const page = await SELF.fetch(`https://sendm8.test/confirm/${token}`);
    expect(await page.text()).toContain("Yes, deliver them");
    expect((await formFor(email))?.status).toBe("pending_confirmation");

    const confirmed = await postConfirm(token, "confirm");
    expect(confirmed.status).toBe(200);
    const confirmedHtml = await confirmed.text();
    expect(confirmedHtml).toContain("Mail&#39;s on its way");
    // The page offers the dashboard, with what that gets them (open-dashboard.test.ts).
    expect(confirmedHtml).toContain("Open your dashboard");
    expect(confirmedHtml).toContain('action="/confirm/sign-in"');

    const form = (await formFor(email))!;
    expect(form.status).toBe("active");
    const formChannels = await db().select().from(channels).where(eq(channels.formId, form.id)).all();
    expect(formChannels).toMatchObject([{ type: "email", label: email }]);

    await waitFor(async () => http.emails().filter((e) => e.to[0] === email && e.subject.startsWith("New message")).length === 2);
    // Until the form is in an account, each notification says what signing in gets them.
    const notice = http.emails().find((e) => e.to[0] === email && e.subject.startsWith("New message"))!;
    expect(notice.text).toContain(`This form isn't in an account yet. Sign in with ${email}`);
    expect(notice.html).toContain("Sign in to sendm8");

    const res = await postJson(email, { message: "fresh" });
    const { id } = await res.json<{ id: string }>();
    const delivered = await waitFor(async () => {
      const row = await getSubmission(id);
      return row?.deliveries.length ? row : undefined;
    });
    expect(delivered.deliveries[0]?.status).toBe("sent");

    // Tokens work once.
    expect((await postConfirm(token, "confirm")).status).toBe(400);
  });

  it("delivers to the form id endpoint too once confirmed", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { a: "b" });
    const { token } = await confirmationToken(http, email);
    await postConfirm(token, "confirm");
    const form = (await formFor(email))!;

    await postJson(form.id, { via: "id" });
    await waitFor(async () => http.emails().some((e) => e.to[0] === email && e.text.includes("via")));
  });

  it("'Not me' disables the form, deletes waiting messages, and stops all future email", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "unwanted" });
    const { token } = await confirmationToken(http, email);

    const declined = await postConfirm(token, "decline");
    expect(await declined.text()).toContain("It&#39;s stopped");

    const form = (await formFor(email))!;
    expect(form).toMatchObject({ status: "disabled", flaggedReason: DECLINED_REASON });
    expect(await listSubmissions(form.id)).toHaveLength(0);

    expect((await postJson(email, { message: "again" })).status).toBe(410);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(1);
  });

  it("rejects unknown, expired and dashboard tokens", async () => {
    expect((await SELF.fetch("https://sendm8.test/confirm/nope")).status).toBe(400);
    expect((await postConfirm("nope", "decline")).status).toBe(400);

    // A dashboard verification token can't be used on /confirm (and vice versa).
    const http = mockFetch();
    const session = await signIn();
    await api("/emails", { method: "POST", body: { email: "dash@zero-signup.dev" }, headers: session.headers });
    const dashToken = http.emails()[0].text.match(/verify\/([\w-]+)/)![1];
    expect((await postConfirm(dashToken, "confirm")).status).toBe(400);

    const email = uniqueEmail();
    await postJson(email, { a: "b" });
    const { token } = await confirmationToken(http, email);
    const verify = await SELF.fetch(`https://sendm8.test/verify/${token}`, { method: "POST" });
    expect(verify.status).toBe(400);
    expect((await formFor(email))?.status).toBe("pending_confirmation");
  });

  it("releases zero-signup submissions that pass a challenge by asking the owner to confirm", async () => {
    const http = mockFetch((req) => (req.url.startsWith("https://challenges.cloudflare.com/") ? Response.json({ success: true, action: "sendm8-challenge" }) : undefined));
    const email = uniqueEmail();
    const res = await postForm(email, { message: "https://a.example https://b.example https://c.example" });
    const id = new URL(res.headers.get("location")!).pathname.split("/")[2]!;
    expect(http.emails()).toHaveLength(0);

    const passed = await SELF.fetch(`https://sendm8.test/c/${id}`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ "cf-turnstile-response": "tok" }),
    });
    await confirmationToken(http, email);
    // The thank-you page says the message waits, as it does without a challenge.
    expect(Object.fromEntries(new URL(passed.headers.get("location")!).searchParams)).toMatchObject({ pending: "1", link: "sending" });
  });
});

describe("an expired confirmation link", () => {
  const day = 24 * 3600_000;
  const expire = (email: string) => db().update(emailAddresses).set({ tokenSentAt: Date.now() - day - 60_000 }).where(eq(emailAddresses.email, email));
  const resend = (token: string, ip = randomIp()) =>
    SELF.fetch(`https://sendm8.test/confirm/${token}/resend`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip },
      body: new URLSearchParams({ lang: "en" }),
    });
  const sentTo = (http: ReturnType<typeof mockFetch>, email: string) => http.emails().filter((e) => e.to[0] === email);

  it("offers a button that emails a fresh link to the same address, once per link", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "Setup test" }, { "user-agent": "curl/8.7.1" });
    const { token } = await confirmationToken(http, email);
    await expire(email);

    // Opening the link sends nothing: the page asks for a click, which a mail scanner doesn't make.
    const page = await SELF.fetch(`https://sendm8.test/confirm/${token}`);
    expect(page.status).toBe(400);
    const html = await page.text();
    expect(html).toContain("We can email a new one to the same address.");
    expect(html).toContain(`<form method="POST" action="/confirm/${token}/resend"`);
    expect(html).toContain("Email me a new link");
    expect(html).not.toContain(email);
    // A confirm or decline sent after the link expired gets the same offer.
    expect(await (await postConfirm(token, "confirm")).text()).toContain("Email me a new link");
    expect(sentTo(http, email)).toHaveLength(1);

    const sent = await resend(token);
    expect(sent.status).toBe(200);
    expect(await sent.text()).toContain("We&#39;ve emailed a new confirmation link to the same address.");
    const fresh = await waitFor(async () => sentTo(http, email)[1]);
    // Worded from the submission that set the form up.
    expect(fresh.text).toContain("An AI assistant or a setup script has set up a form for you");
    const freshToken = fresh.text.match(/\/confirm\/([\w-]+)/)![1]!;
    expect(freshToken).not.toBe(token);

    // The old link is spent: no button, and no second email from it.
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text()).not.toContain("Email me a new link");
    expect((await resend(token)).status).toBe(400);
    await new Promise((r) => setTimeout(r, 50));
    expect(sentTo(http, email)).toHaveLength(2);

    // And the fresh one confirms.
    expect((await postConfirm(freshToken, "confirm")).status).toBe(200);
    expect((await formFor(email))?.status).toBe("active");
  });

  it("stays within the inbox's daily cap and keeps the link for another day, saying nothing of why", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "hello" });
    const { token } = await confirmationToken(http, email);
    await expire(email);
    const cap = getLimits(env).confirmationEmailsPerInboxPerDay;
    await db()
      .insert(usageDaily)
      .values({ scope: "confirm_inbox", scopeId: email, day: dayKey(Date.now()), emails: cap })
      .onConflictDoUpdate({ target: [usageDaily.scope, usageDaily.scopeId, usageDaily.day], set: { emails: cap } });

    const refused = await resend(token);
    const text = await refused.text();
    expect(text).toContain("We couldn&#39;t send a new link.");
    expect(text).toContain("Try again tomorrow.");
    expect(sentTo(http, email)).toHaveLength(1);
    // Nothing was spent, so the link still offers a fresh one.
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text()).toContain("Email me a new link");
  });

  it("never emails an address whose confirmation bounced, and reads the same as any other refusal", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "hello" });
    const { token } = await confirmationToken(http, email);
    await expire(email);
    await suppress(db(), email, "bounce", "mailbox does not exist");

    expect(await (await resend(token)).text()).toContain("We couldn&#39;t send a new link.");
    await new Promise((r) => setTimeout(r, 50));
    expect(sentTo(http, email)).toHaveLength(1);
  });

  it("offers nothing for an unknown link, or once the form is confirmed or claimed", async () => {
    const http = mockFetch();
    expect(await (await SELF.fetch("https://sendm8.test/confirm/not-a-real-token")).text()).not.toContain("Email me a new link");
    expect((await resend("not-a-real-token")).status).toBe(400);

    const email = uniqueEmail();
    await postJson(email, { message: "hello" });
    const { token } = await confirmationToken(http, email);
    await expire(email);
    // The owner signed in with the address meanwhile, so the form is in an account.
    await db().update(forms).set({ userId: (await createUser()).id, status: "active" }).where(eq(forms.ownerEmail, email));
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text()).not.toContain("Email me a new link");
    expect((await resend(token)).status).toBe(400);
    await new Promise((r) => setTimeout(r, 50));
    expect(sentTo(http, email)).toHaveLength(1);
  });

  it("is rate-limited per IP like other public actions", async () => {
    mockFetch();
    const ip = "198.51.100.77";
    let limited = false;
    for (let i = 0; i < 12 && !limited; i++) limited = (await resend("not-a-real-token", ip)).status === 429;
    expect(limited).toBe(true);
  });
});

describe("the status link", () => {
  type Pending = { ok: true; id: string; pending?: string; message?: string; status_url?: string };
  const check = (url: string, ip = randomIp()) => SELF.fetch(url, { headers: { "cf-connecting-ip": ip } });
  const hour = 3600_000;

  it("comes with a JSON response while the form waits, and answers only where the confirmation stands", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const first = await (await postJson(email, { message: "Setup test" })).json<Pending>();
    const form = (await formFor(email))!;
    expect(first.status_url).toMatch(new RegExp(`^https://sendm8\\.test/f/status/${form.id}\\.[0-9a-z]+\\.[0-9a-f]{32}$`));
    await confirmationToken(http, email);
    const sentAt = (await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get())!.tokenSentAt!;

    const res = await check(first.status_url!);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({
      status: "pending",
      confirmation_sent_at: new Date(sentAt).toISOString(),
      can_resend_at: new Date(sentAt + 24 * hour).toISOString(),
      confirmation_bounced: false,
    });
    // Nothing about the owner: not the address, masked or whole.
    expect(text).not.toContain("@");

    // Confirmed: active, and nothing pending to send.
    const { token } = await confirmationToken(http, email);
    await postConfirm(token, "confirm");
    expect(await (await check(first.status_url!)).json()).toEqual({ status: "active", confirmation_sent_at: null, can_resend_at: null, confirmation_bounced: false });
    // A live form's JSON response has no status link; nor does a browser's post, which gets a redirect.
    expect((await (await postJson(email, { message: "live" })).json<Pending>()).status_url).toBeUndefined();
    await waitFor(async () => http.emails().find((e) => e.text?.includes("live")));
  });

  it("says when the owner said 'Not me', and when the form is gone", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const { status_url } = await (await postJson(email, { message: "unwanted" })).json<Pending>();
    const { token } = await confirmationToken(http, email);
    await postConfirm(token, "decline");
    expect(await (await check(status_url!)).json()).toEqual({ status: "declined", confirmation_sent_at: null, can_resend_at: null, confirmation_bounced: false });

    await db().delete(forms).where(eq(forms.ownerEmail, email));
    expect(await (await check(status_url!)).json()).toEqual({ status: "deleted", confirmation_sent_at: null, can_resend_at: null, confirmation_bounced: false });
  });

  it("works for its own form only, never by email address, and expires after a week", async () => {
    mockFetch();
    const email = uniqueEmail();
    const { status_url } = await (await postJson(email, { message: "hi" })).json<Pending>();
    const form = (await formFor(email))!;
    const other = await createForm();
    const [, expiry, signature] = status_url!.split("/").at(-1)!.split(".");

    for (const forged of [`${other.id}.${expiry}.${signature}`, `${form.id}.${expiry}.${"0".repeat(32)}`, `${form.id}.zzzzzzzz.${signature}`, email, encodeURIComponent(email), form.id]) {
      const res = await check(`https://sendm8.test/f/status/${forged}`);
      expect(res.status, forged).toBe(404);
      expect(await res.json()).toEqual({ error: { code: "not_found", message: "No such status link." } });
    }

    const old = await statusUrl(env, form.id, Date.now() - 7 * 24 * hour - 1);
    const expired = await check(old);
    expect(expired.status).toBe(410);
    expect((await expired.json<{ error: { code: string } }>()).error.code).toBe("status_link_expired");
    expect((await check(await statusUrl(env, form.id, Date.now() - 6 * 24 * hour))).status).toBe(200);
  });

  it("says when the form's own confirmation bounced, so the assistant can ask for the right address", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    const { status_url } = await (await postJson(email, { message: "Setup test" })).json<Pending>();
    await confirmationToken(http, email);
    await suppress(db(), email, "bounce", "mailbox does not exist");

    const later = await (await postJson(email, { message: "again" })).json<Pending>();
    expect(later.message).toContain(`the confirmation email to ${email[0]}…${email.slice(email.indexOf("@"))} bounced`);
    expect(later.message).toContain("if it's wrong, post to the endpoint for the right one");
    expect(later.message).not.toContain(email);
    expect(await (await check(status_url!)).json()).toMatchObject({ status: "pending", can_resend_at: null, confirmation_bounced: true });
  });

  it("says nothing of a complaint, or of a bounce from before the form's confirmation went", async () => {
    const http = mockFetch();
    const complained = uniqueEmail();
    const first = await (await postJson(complained, { message: "hi" })).json<Pending>();
    await confirmationToken(http, complained);
    await suppress(db(), complained, "complaint", "spam complaint");
    expect((await (await postJson(complained, { message: "again" })).json<Pending>()).message).not.toContain("bounced");
    expect(await (await check(first.status_url!)).json()).toMatchObject({ confirmation_bounced: false });

    // Suppressed before this endpoint existed: no confirmation went for it, so there's none to report.
    const earlier = uniqueEmail();
    await suppress(db(), earlier, "bounce", "mailbox does not exist", Date.now() - 1000);
    const res = await (await postJson(earlier, { message: "hi" })).json<Pending>();
    expect(res.message).not.toContain("bounced");
    expect(await (await check(res.status_url!)).json()).toMatchObject({ confirmation_bounced: false });
  });

  it("is rate-limited per IP like other public actions", async () => {
    mockFetch();
    const email = uniqueEmail();
    const { status_url } = await (await postJson(email, { message: "hi" })).json<Pending>();
    const ip = "198.51.100.78";
    let limited: Response | undefined;
    for (let i = 0; i < 12 && !limited; i++) {
      const res = await check(status_url!, ip);
      if (res.status === 429) limited = res;
    }
    expect(limited).toBeDefined();
    expect((await limited!.json<{ error: { code: string } }>()).error.code).toBe("rate_limited");
  });
});

describe("forms nobody confirmed", () => {
  const day = 24 * 3600_000;
  const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };

  /** A no-account form made `age` days ago, its address last emailed `sentDaysAgo` days ago, holding one message with a stored file. */
  async function waitingForm(age: number, sentDaysAgo = age) {
    const email = uniqueEmail();
    const form = await createForm({ userId: null, ownerEmail: email, ownerInbox: email, status: "pending_confirmation", createdAt: Date.now() - age * day });
    await db().insert(emailAddresses).values({ id: newId(), userId: null, email, tokenHash: `t-${email}`, tokenSentAt: Date.now() - sentDaysAgo * day, createdAt: form.createdAt });
    const id = newId();
    const key = `f/${form.id}/${id}/file1`;
    await env.FILES!.put(key, "hello");
    const files = [{ id: "file1", field: "cv", name: "cv.txt", size: 5, type: "text/plain", key }];
    await db().insert(submissions).values({ id, formId: form.id, data: { message: "hi" }, meta: { ...meta, files, storageScope: `form:${form.id}` }, status: "ok", createdAt: form.createdAt });
    await db().insert(storageUsage).values({ scope: "form", scopeId: form.id, bytes: 5 });
    return { form, email, id, key };
  }
  const bytes = async (formId: string) => (await db().select().from(storageUsage).where(and(eq(storageUsage.scope, "form"), eq(storageUsage.scopeId, formId))).get())?.bytes;

  it("deletes them after 30 days, with their messages and files, and keeps the rest", async () => {
    const old = await waitingForm(31);
    const recent = await waitingForm(29);
    // A link sent an hour ago still works, so its form waits another day.
    const live = await waitingForm(40, 1 / 24);
    const confirmed = await waitingForm(45);
    await db().update(forms).set({ status: "active" }).where(eq(forms.id, confirmed.form.id));
    const claimed = await waitingForm(45);
    await db().update(forms).set({ userId: (await createUser()).id }).where(eq(forms.id, claimed.form.id));

    await cleanup(env, Date.now());

    expect(await formFor(old.email)).toBeUndefined();
    expect(await getSubmission(old.id)).toBeUndefined();
    expect(await env.FILES!.get(old.key)).toBeNull();
    expect(await bytes(old.form.id)).toBe(0);
    // The address's record stays, so its cooldown still holds if someone posts to it again.
    expect(await db().select().from(emailAddresses).where(eq(emailAddresses.email, old.email)).get()).toBeDefined();

    for (const kept of [recent, live, confirmed, claimed]) {
      expect(await formFor(kept.email), kept.email).toBeDefined();
      expect(await getSubmission(kept.id)).toBeDefined();
      expect(await env.FILES!.get(kept.key)).not.toBeNull();
      expect(await bytes(kept.form.id)).toBe(5);
    }
  });

  it("keeps them when pendingFormRetentionDays is 0", async () => {
    const old = await waitingForm(90);
    await cleanup({ ...env, LIMITS_JSON: '{"pendingFormRetentionDays": 0}' } as Env, Date.now());
    expect(await formFor(old.email)).toBeDefined();
    await cleanup(env, Date.now());
    expect(await formFor(old.email)).toBeUndefined();
  });
});

describe("claiming", () => {
  it("moves unclaimed forms into the account when the owner signs in", async () => {
    mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "before signup" });

    const owner = await createUser({ email });
    const session = await signIn(owner.id);
    await api("/me", { headers: session.headers });

    const list = await api<Data<FormDto[]>>("/forms", { headers: session.headers });
    expect(list.body.data).toHaveLength(1);
    const [form] = list.body.data;
    expect(form).toMatchObject({ status: "active", emailEndpoint: `https://sendm8.test/f/${email}`, monthlyLimit: 1000 });

    const formChannels = await api<Data<ChannelDto[]>>(`/forms/${form!.id}/channels`, { headers: session.headers });
    expect(formChannels.body.data).toMatchObject([{ type: "email", recipientVerified: true }]);

    // The email endpoint keeps working and now delivers straight away.
    const http = mockFetch();
    await postJson(email, { message: "after signup" });
    await waitFor(async () => http.emails().some((e) => e.to[0] === email));
  });

  it("reuses an address the user already added and re-points the channel", async () => {
    const http = mockFetch();
    const email = uniqueEmail();
    await postJson(email, { a: "b" });
    const { token } = await confirmationToken(http, email);
    await postConfirm(token, "confirm");

    const owner = await createUser({ email });
    const existing = await addAddress(owner.id, email, true);
    const session = await signIn(owner.id);
    await api("/me", { headers: session.headers });

    const addresses = await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).all();
    expect(addresses.map((a) => a.id)).toEqual([existing.id]);

    const form = (await formFor(email))!;
    expect(form.userId).toBe(owner.id);
    const list = await api<Data<ChannelDto[]>>(`/forms/${form.id}/channels`, { headers: session.headers });
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]?.recipientVerified).toBe(true);
  });

  it("re-opens a form the owner previously declined, but not one an admin disabled", async () => {
    const http = mockFetch();
    const declinedEmail = uniqueEmail();
    await postJson(declinedEmail, { a: "b" });
    await postConfirm((await confirmationToken(http, declinedEmail)).token, "decline");

    const adminEmail = uniqueEmail();
    await postJson(adminEmail, { a: "b" });
    await db().update(forms).set({ status: "disabled", flaggedReason: "phishing" }).where(eq(forms.ownerEmail, adminEmail));

    for (const [email, expected] of [
      [declinedEmail, { status: "active", flaggedReason: null }],
      [adminEmail, { status: "disabled", flaggedReason: "phishing" }],
    ] as const) {
      const owner = await createUser({ email });
      await api("/me", { headers: (await signIn(owner.id)).headers });
      expect(await formFor(email)).toMatchObject({ userId: owner.id, ...expected });
    }
  });

  it("delivers what was waiting once a pending form is claimed", async () => {
    mockFetch();
    const email = uniqueEmail();
    await postJson(email, { message: "sent before I signed up" });

    const http = mockFetch();
    const owner = await createUser({ email });
    await api("/me", { headers: (await signIn(owner.id)).headers });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email && e.text.includes("sent before I signed up")));
    expect(sent).toBeTruthy();
  });

  it("claims forms sent to a +tag of the user's address, which lands in the same inbox", async () => {
    mockFetch();
    const base = uniqueEmail();
    const tagged = base.replace("@", "+folio@");
    await postJson(tagged, { message: "from my portfolio" });

    const http = mockFetch();
    const owner = await createUser({ email: base });
    const session = await signIn(owner.id);
    await api("/me", { headers: session.headers });

    expect(await formFor(tagged)).toMatchObject({ userId: owner.id, status: "active" });
    // The tagged address joins the account as its own verified recipient, and the backlog goes to it.
    const address = await db().select().from(emailAddresses).where(eq(emailAddresses.email, tagged)).get();
    expect(address).toMatchObject({ userId: owner.id });
    expect(address?.verifiedAt).not.toBeNull();
    await waitFor(async () => http.emails().find((e) => e.to[0] === tagged && e.text.includes("from my portfolio")));
  });

  it("never claims someone else's +tag, or a sibling tag of your own", async () => {
    mockFetch();
    const victim = uniqueEmail();
    const theirs = victim.replace("@", "+shop@");
    const sibling = victim.replace("@", "+blog@");
    await postJson(theirs, { a: "b" });
    await postJson(sibling, { a: "b" });
    await postJson(victim, { a: "b" });

    // Same domain, different person. LIKE wildcards in their address mustn't match either.
    for (const email of [victim.replace("owner", "other"), victim.replace("owner", "own_r")]) {
      const someone = await createUser({ email });
      await api("/me", { headers: (await signIn(someone.id)).headers });
    }
    // A tagged sign-in only proves that one tag.
    const tagOwner = await createUser({ email: victim.replace("@", "+other@") });
    await api("/me", { headers: (await signIn(tagOwner.id)).headers });

    for (const email of [theirs, sibling, victim]) expect((await formFor(email))?.userId).toBeNull();
  }, 20_000);

  it("claims every spelling of a Gmail inbox when its owner signs in, which lifts the waiting-forms cap", async () => {
    mockFetch();
    const name = `gm${Date.now()}${counter++}`;
    const spellings = [`${name.slice(0, 2)}.${name.slice(2)}@gmail.com`, `${name}@googlemail.com`, `${name}+a@googlemail.com`];
    for (const alias of spellings) expect((await postJson(alias, { message: "hi" })).status).toBe(200);
    expect((await postJson(`${name}+more@gmail.com`, { message: "hi" })).status).toBe(429);

    // Even signed in with a tag: Gmail delivers every +tag and dot to the same inbox.
    const owner = await createUser({ email: `${name}+login@gmail.com` });
    await api("/me", { headers: (await signIn(owner.id)).headers });
    for (const alias of spellings) expect((await formFor(alias))?.userId, alias).toBe(owner.id);
    expect((await postJson(`${name}+more@gmail.com`, { message: "hi" })).status).toBe(200);
  });

  it("only claims by inbox where the signed-in address is sure to reach it", async () => {
    mockFetch();
    const base = `kim${Date.now()}${counter++}@mail-host.dev`;
    await postJson(base.replace("@", "+blog@"), { message: "hi" });
    // Outside Gmail a +tag could be a mailbox of its own, so a tagged sign-in still claims only itself.
    const tagOwner = await createUser({ email: base.replace("@", "+shop@") });
    await api("/me", { headers: (await signIn(tagOwner.id)).headers });
    expect((await formFor(base.replace("@", "+blog@")))?.userId).toBeNull();
    // The untagged address owns them all.
    const owner = await createUser({ email: base });
    await api("/me", { headers: (await signIn(owner.id)).headers });
    expect((await formFor(base.replace("@", "+blog@")))?.userId).toBe(owner.id);
  });

  it("moves in forms sent to another address when its owner chooses to, and delivers what waited", async () => {
    mockFetch();
    const siteAddress = uniqueEmail();
    await postJson(siteAddress, { message: "a pledge from the live site" });
    expect(await formFor(siteAddress)).toMatchObject({ userId: null, status: "pending_confirmation" });

    // Signed in with a different address, the dashboard starts empty...
    const owner = await createUser({ email: uniqueEmail() });
    const session = await signIn(owner.id);
    await api("/me", { headers: session.headers });
    expect((await formFor(siteAddress))?.userId).toBeNull();

    // ...until they add the address the form sends to, and choose to move its forms.
    const http = mockFetch();
    await api("/emails", { method: "POST", body: { email: siteAddress }, headers: session.headers });
    const token = (await waitFor(async () => http.emails().find((e) => e.to[0] === siteAddress && /verify\//.test(e.text)))).text.match(/verify\/([\w-]+)/)![1];
    const shown = (await formFor(siteAddress))!.id;
    const page = await SELF.fetch(`https://sendm8.test/verify/${token}`, { method: "POST", body: new URLSearchParams({ action: "move", shown }) });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("moved to the account");

    expect(await formFor(siteAddress)).toMatchObject({ userId: owner.id, status: "active" });
    await waitFor(async () => http.emails().find((e) => e.to[0] === siteAddress && e.text.includes("a pledge from the live site")));
    // One address row, owned by the user: the zero-signup one was merged into it.
    const rows = await db().select().from(emailAddresses).where(eq(emailAddresses.email, siteAddress)).all();
    expect(rows.map((r) => r.userId)).toEqual([owner.id]);
  });

  it("leaves forms made later for another address on the account where they are, verified or not", async () => {
    mockFetch();
    const owner = await createUser({ email: uniqueEmail() });
    const extra = uniqueEmail();
    await addAddress(owner.id, extra, true);
    const unverified = uniqueEmail();
    await addAddress(owner.id, unverified, false);

    await postJson(extra, { message: "after verifying" });
    await postJson(unverified.replace("@", "+x@"), { message: "not proven yet" });
    await api("/me", { headers: (await signIn(owner.id)).headers });

    // Its owner agreed to get this account's notifications, not to hand it their forms.
    expect(await formFor(extra)).toMatchObject({ userId: null, status: "pending_confirmation" });
    // An address that was added but never verified proves nothing.
    expect((await formFor(unverified.replace("@", "+x@")))?.userId).toBeNull();
  }, 20_000);

  it("never confirms or claims an endpoint on a throwaway or reserved domain, even one made before they were refused", async () => {
    const http = mockFetch();
    const { sha256Hex } = await import("../src/lib/crypto");
    const legacy = async (address: string) => {
      const token = `legacy-${crypto.randomUUID()}`;
      const form = await createForm({ userId: null, ownerEmail: address, status: "pending_confirmation" });
      await db().insert(emailAddresses).values({ id: crypto.randomUUID(), userId: null, email: address, tokenHash: await sha256Hex(token), tokenSentAt: Date.now(), createdAt: Date.now() });
      return { form, token, address };
    };
    const stuck = [await legacy(`old${counter++}@guerrillamailblock.com`), await legacy(`old${counter++}@yopmail.com`)];

    // The confirmation link is refused as if it had expired, and the form stays shut.
    for (const { token, address } of stuck) {
      expect((await postConfirm(token, "confirm")).status, address).toBe(400);
      expect((await formFor(address))?.status, address).toBe("pending_confirmation");
    }
    // Signing in with such an address (an account made on a throwaway inbox) claims nothing either.
    const owner = await createUser({ email: stuck[0]!.address });
    await api("/me", { headers: (await signIn(owner.id)).headers });
    expect(await formFor(stuck[0]!.address)).toMatchObject({ userId: null, status: "pending_confirmation" });
    // And new posts to those endpoints are refused outright, with nothing emailed.
    expect((await postJson(stuck[0]!.address, { message: "hi" })).status).toBe(400);
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails().filter((e) => stuck.some((x) => x.address === e.to[0]))).toHaveLength(0);
  });

  it("doesn't claim for unverified emails", async () => {
    mockFetch();
    const email = uniqueEmail();
    await postJson(email, { a: "b" });
    const owner = await createUser({ email, emailVerified: false });
    await api("/me", { headers: (await signIn(owner.id)).headers });
    expect((await formFor(email))?.userId).toBeNull();
  });
});

describe("one inbox, however it's spelled", () => {
  // Dec 2026: one attacker opened ~940 endpoints for three Gmail inboxes, ~310 +tag aliases each, so each
  // person got hundreds of confirmation emails they never asked for.
  const gmailInbox = () => `victim${Date.now()}${counter++}`;
  type Failure = { ok: false; error: { code: string; message: string } };

  it("stops opening endpoints for an inbox that already has forms waiting to be confirmed", async () => {
    const http = mockFetch();
    const name = gmailInbox();
    const limit = getLimits(env).unconfirmedFormsPerInbox;
    const aliases = Array.from({ length: limit }, (_, i) => `${name}+sm8vgv${i}@gmail.com`);
    for (const alias of aliases) expect((await postJson(alias, { message: "hi" })).status, alias).toBe(200);
    // Every spelling that lands in the same Gmail inbox counts: tags, dots, googlemail.com.
    for (const alias of [`${name}+sm8another@gmail.com`, `${name.slice(0, 3)}.${name.slice(3)}@gmail.com`, `${name}+x@googlemail.com`, `${name.toUpperCase()}@GMAIL.COM`]) {
      const res = await postJson(alias, { message: "hi" });
      expect(res.status, alias).toBe(429);
      const body = await res.json<Failure>();
      expect(body.error.code).toBe("unconfirmed_forms_waiting");
      expect(body.error.message).toContain("waiting to be confirmed");
      expect(body.error.message).toContain("sign in");
      expect(await formFor(alias.toLowerCase())).toBeUndefined();
    }
    const stored = await db().select().from(forms).where(eq(forms.ownerInbox, `${name}@gmail.com`)).all();
    expect(stored.map((f) => f.ownerEmail).sort()).toEqual([...aliases].sort());

    // Endpoints that already exist keep taking submissions.
    expect((await postJson(aliases[0]!, { message: "still here" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0]!.startsWith(name))).toHaveLength(limit);
  });

  it("treats a trailing dot on the domain as the same address, so it can't open a second endpoint", async () => {
    // A reviewer reproduced it: after three victim+i@gmail.com forms, victim@gmail.com. and friends each
    // opened a new endpoint with its own confirmation email.
    const http = mockFetch();
    const name = gmailInbox();
    const limit = getLimits(env).unconfirmedFormsPerInbox;
    for (let i = 0; i < limit; i++) expect((await postJson(`${name}+${i}@gmail.com`, { message: "hi" })).status).toBe(200);
    for (const alias of [`${name}@gmail.com.`, `${name.slice(0, 2)}.${name.slice(2)}@gmail.com.`, `${name}@googlemail.com.`, `${name}@gmail.com..`]) {
      expect((await postJson(alias, { message: "hi" })).status, alias).toBe(429);
    }
    // And with no other forms, the dotted spelling is the plain address's own endpoint.
    const plain = `${gmailInbox()}@gmail.com`;
    expect((await postJson(`${plain}.`, { message: "one" })).status).toBe(200);
    expect((await postJson(`${plain}..`, { message: "two" })).status).toBe(200);
    const forms_ = await db().select().from(forms).where(eq(forms.ownerInbox, plain)).all();
    expect(forms_.map((f) => f.ownerEmail)).toEqual([plain]);
    expect(await listSubmissions(forms_[0]!.id)).toHaveLength(2);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0]!.startsWith(name))).toHaveLength(limit);
  });

  it("forgets forms left unconfirmed for more than 30 days", async () => {
    mockFetch();
    const name = gmailInbox();
    for (let i = 0; i < getLimits(env).unconfirmedFormsPerInbox; i++) await postJson(`${name}+${i}@gmail.com`, { message: "hi" });
    expect((await postJson(`${name}+later@gmail.com`, { message: "hi" })).status).toBe(429);
    await db().update(forms).set({ createdAt: Date.now() - 31 * 24 * 3600_000 }).where(eq(forms.ownerEmail, `${name}+0@gmail.com`));
    expect((await postJson(`${name}+later@gmail.com`, { message: "hi" })).status).toBe(200);
  });

  it("still gives honeypot hits their silent fake success on a capped or declined inbox", async () => {
    const http = mockFetch();
    const capped = gmailInbox();
    for (let i = 0; i < getLimits(env).unconfirmedFormsPerInbox; i++) await postJson(`${capped}+${i}@gmail.com`, { message: "hi" });
    const declined = gmailInbox();
    await postJson(`${declined}+a@gmail.com`, { message: "hi" });
    await postConfirm((await confirmationToken(http, `${declined}+a@gmail.com`)).token, "decline");
    for (const alias of [`${capped}+bot@gmail.com`, `${declined}+bot@gmail.com`]) {
      const res = await postJson(alias, { _gotcha: "bot", message: "hi" });
      expect(res.status, alias).toBe(200);
      expect((await res.json<{ ok: boolean }>()).ok).toBe(true);
      expect(await formFor(alias)).toBeUndefined();
    }
  });

  it("explains it to visitors in their language", async () => {
    mockFetch();
    const name = gmailInbox();
    for (let i = 0; i < getLimits(env).unconfirmedFormsPerInbox; i++) await postJson(`${name}+${i}@gmail.com`, { message: "hi" });
    const res = await postJson(`${name}+more@gmail.com`, { message: "salut" }, { "accept-language": "fr" });
    expect((await res.json<Failure>()).error.message).toBe(messagesFor("fr").visitor.unconfirmed_forms_waiting);
  });

  it("lets someone who confirms as they go keep adding aliases", async () => {
    // Real use: kbxfyva9+stats@ and kbxfyva9+raingo@ are two confirmed forms of one person.
    const http = mockFetch();
    const base = `kbx${Date.now()}${counter++}`;
    const limit = getLimits(env).unconfirmedFormsPerInbox;
    for (let i = 0; i < limit; i++) expect((await postJson(`${base}+site${i}@mail.grokbot.com`, { message: "hi" })).status).toBe(200);
    expect((await postJson(`${base}+one-more@mail.grokbot.com`, { message: "hi" })).status).toBe(429);

    await postConfirm((await confirmationToken(http, `${base}+site0@mail.grokbot.com`)).token, "confirm");
    expect((await postJson(`${base}+one-more@mail.grokbot.com`, { message: "hi" })).status).toBe(200);
    expect((await formFor(`${base}+one-more@mail.grokbot.com`))?.ownerInbox).toBe(`${base}@mail.grokbot.com`);

    // Forms in an account don't count either.
    const owner = await createUser();
    await db().update(forms).set({ userId: owner.id, status: "active" }).where(eq(forms.ownerEmail, `${base}+site1@mail.grokbot.com`));
    expect((await postJson(`${base}+two-more@mail.grokbot.com`, { message: "hi" })).status).toBe(200);
  });

  it("treats 'Not me' on one alias as 'Not me' for the whole inbox", async () => {
    const http = mockFetch();
    const name = gmailInbox();
    const [first, second] = [`${name}+a@gmail.com`, `${name.slice(0, 2)}.${name.slice(2)}@gmail.com`];
    await postJson(first, { message: "hi" });
    await postJson(second, { message: "hi" });
    await confirmationToken(http, second);
    await postConfirm((await confirmationToken(http, first)).token, "decline");
    const sent = http.emails().length;

    // No new endpoint for any spelling of that inbox.
    const third = `${name}+c@googlemail.com`;
    const refused = await postJson(third, { message: "hi" });
    expect(refused.status).toBe(410);
    const body = await refused.json<Failure>();
    expect(body.error.code).toBe("inbox_declined");
    expect(body.error.message).toContain("sign in");
    expect(await formFor(third)).toBeUndefined();
    const french = await postJson(`${name}+d@gmail.com`, { message: "salut" }, { "accept-language": "fr" });
    expect((await french.json<Failure>()).error.message).toBe(messagesFor("fr").visitor.inbox_declined);

    // Its other waiting endpoints stop too, by address or by form ID, and nothing more is emailed.
    const waiting = (await formFor(second))!;
    expect((await postJson(second, { message: "again" })).status).toBe(410);
    expect((await postJson(waiting.id, { message: "again" })).status).toBe(410);
    await db().update(emailAddresses).set({ tokenSentAt: null }).where(eq(emailAddresses.email, second));
    expect(await sendOwnerConfirmation(env, waiting, null)).toBe(false);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().length).toBe(sent);
  });
});

describe("confirmation emails per inbox", () => {
  const day = 24 * 3600_000;
  const ageConfirmation = (email: string, ms: number) => db().update(emailAddresses).set({ tokenSentAt: Date.now() - ms }).where(eq(emailAddresses.email, email));
  // Confirmations and reminders only: a confirmed alias also gets the messages that waited for it.
  const sentTo = (http: ReturnType<typeof mockFetch>, prefix: string) => http.emails().filter((e) => e.to[0]!.startsWith(prefix) && /\/confirm\//.test(e.text));

  it("sends one inbox at most a few a day across all its aliases, counting re-sends and reminders", async () => {
    const http = mockFetch();
    const name = `inbox${Date.now()}${counter++}`;
    const perDay = getLimits(env).confirmationEmailsPerInboxPerDay;
    const aliases = Array.from({ length: perDay }, (_, i) => `${name}+${i}@gmail.com`);
    for (const alias of aliases) await postForm(alias, { message: "a real enquiry" }, { referer: "https://bakery-orders.dev/" });
    await waitFor(async () => sentTo(http, name).length === perDay);

    // Confirming one makes room for a new alias, but today's emails for this inbox are used up.
    await postConfirm((await confirmationToken(http, aliases[0]!)).token, "confirm");
    const late = `${name.slice(0, 3)}.${name.slice(3)}+late@gmail.com`;
    expect((await postJson(late, { message: "hi" })).status).toBe(200);
    // Nor does a waiting alias get its daily re-send.
    await ageConfirmation(aliases[1]!, day + 60_000);
    await postJson(aliases[1]!, { message: "again" });
    // Nor a reminder.
    await ageConfirmation(aliases[2]!, 4 * day);
    await sendConfirmationReminders(env);
    await new Promise((r) => setTimeout(r, 100));
    expect(sentTo(http, name)).toHaveLength(perDay);
    expect(sentTo(http, `${name.slice(0, 3)}.`)).toHaveLength(0);

    // The next day there's room again, for both that wait.
    await db().delete(usageDaily).where(and(eq(usageDaily.scope, "confirm_inbox"), eq(usageDaily.scopeId, `${name}@gmail.com`)));
    await sendConfirmationReminders(env);
    const later = sentTo(http, name).slice(perDay);
    expect(later.map((e) => e.to[0]).sort()).toEqual([aliases[1], aliases[2]]);
    for (const email of later) expect(email.subject).toMatch(/^Still waiting: \d messages? on bakery-orders\.dev$/);
  }, 30_000);

  it("when the inbox's cap holds an email back, keeps the address's last send time and says so to whoever posted", async () => {
    type Pending = { ok: true; pending?: string; message?: string };
    const http = mockFetch();
    const email = uniqueEmail();
    const full = () => db().insert(usageDaily).values({ scope: "confirm_inbox", scopeId: email, day: dayKey(Date.now()), emails: getLimits(env).confirmationEmailsPerInboxPerDay });

    // A brand-new endpoint whose inbox has had today's emails: nothing is sent, and the note says so.
    await full();
    const first = await (await postJson(email, { message: "first" })).json<Pending>();
    expect(first.pending).toBe("confirmation");
    expect(first.message).not.toContain("now");
    expect(first.message).toContain("already had today's confirmation emails");
    // The next UTC midnight, with its day.
    expect(first.message).toContain(`post again after ${utcMoment(Math.floor(Date.now() / day + 1) * day)} to send a new one`);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(0);

    // An address last emailed 4 days ago keeps that time, so its reminder still comes when there's room.
    const sentAt = Date.now() - 4 * day;
    await db().update(emailAddresses).set({ tokenSentAt: sentAt, tokenHash: "earlier-link" }).where(eq(emailAddresses.email, email));
    await postForm(email, { message: "a real enquiry" }, { referer: "https://bakery-orders.dev/" });
    await new Promise((r) => setTimeout(r, 100));
    const address = await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get();
    expect(address).toMatchObject({ tokenSentAt: sentAt, tokenHash: "earlier-link", remindedAt: null });

    // The reminder is held back too, without spending anything or marking it sent.
    await sendConfirmationReminders(env);
    expect(await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get()).toMatchObject({ tokenSentAt: sentAt, remindedAt: null });
    const counted = await db().select().from(usageDaily).where(and(eq(usageDaily.scope, "confirm_inbox"), eq(usageDaily.scopeId, email))).get();
    expect(counted?.emails).toBe(getLimits(env).confirmationEmailsPerInboxPerDay);

    // Tomorrow it goes.
    await db().delete(usageDaily).where(and(eq(usageDaily.scope, "confirm_inbox"), eq(usageDaily.scopeId, email)));
    await sendConfirmationReminders(env);
    expect(sentTo(http, email)).toHaveLength(1);
  });

  it("never reminds an alias of an inbox whose owner said 'Not me' to another", async () => {
    const http = mockFetch();
    const name = `remind${Date.now()}${counter++}`;
    const [declined, waiting] = [`${name}+a@example-mail.dev`, `${name}+b@example-mail.dev`];
    await postForm(waiting, { message: "a real enquiry" }, { referer: "https://bakery-orders.dev/" });
    await confirmationToken(http, waiting);
    await postForm(declined, { message: "a real enquiry" }, { referer: "https://bakery-orders.dev/" });
    await postConfirm((await confirmationToken(http, declined)).token, "decline");
    await ageConfirmation(waiting, 4 * day);

    const before = http.emails().length;
    await sendConfirmationReminders(env);
    expect(http.emails().slice(before).filter((e) => e.to[0]!.startsWith(name))).toHaveLength(0);
  });
});

describe("the site-wide limit on new endpoints per hour", () => {
  const hour = () => hourKey(Date.now());
  const fill = (used: number) => db().insert(usageDaily).values({ scope: "zero_signup_hour", scopeId: "all", day: hour(), emails: used });
  const pausedAlerts = (http: ReturnType<typeof mockFetch>) => http.to("alerts.example.com").filter((r) => JSON.stringify(r.body).includes("New email endpoints paused"));

  it("stops opening new endpoints for the rest of the hour, tells the operator once, and leaves other forms alone", async () => {
    const http = mockFetch();
    const limit = getLimits(env).zeroSignupFormsPerHour;
    await fill(limit - 1);
    const last = uniqueEmail();
    expect((await postJson(last, { message: "hi" })).status).toBe(200);

    for (const email of [uniqueEmail(), uniqueEmail()]) {
      const res = await postJson(email, { message: "hi" });
      expect(res.status).toBe(429);
      const body = await res.json<{ ok: false; error: { code: string; message: string } }>();
      expect(body.error.code).toBe("new_forms_paused");
      expect(body.error.message).toContain("sign in");
      // Seconds until the next clock hour, when new forms open again.
      const retryAfter = Number(res.headers.get("retry-after"));
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(3600);
      expect(Math.abs(Date.now() + retryAfter * 1000 - Math.ceil(Date.now() / 3600_000) * 3600_000)).toBeLessThan(2000);
      expect(await formFor(email)).toBeUndefined();
    }
    await waitFor(async () => pausedAlerts(http).length > 0);
    await new Promise((r) => setTimeout(r, 100));
    expect(pausedAlerts(http)).toHaveLength(1);
    // It says which hour, the cap and when new forms resume.
    const alert = JSON.stringify(pausedAlerts(http)[0]!.body);
    const next = new Date(Math.floor(Date.now() / 3600_000 + 1) * 3600_000).toISOString().slice(11, 16);
    expect(alert).toContain(`${hour().replace("T", " ")}:00`);
    expect(alert).toContain(String(limit));
    expect(alert).toContain(`${next} UTC`);

    // Endpoints that exist, by address or ID, and forms in accounts carry on.
    expect((await postJson(last, { message: "again" })).status).toBe(200);
    expect((await postJson((await formFor(last))!.id, { message: "again" })).status).toBe(200);
    expect((await postJson((await createForm()).id, { message: "hi" })).status).toBe(200);
  });

  it("gives back the caller's per-IP slot when the hour is paused, so retries don't cost them tomorrow", async () => {
    mockFetch();
    const ip = "198.51.100.140";
    await fill(getLimits(env).zeroSignupFormsPerHour);
    for (let i = 0; i < 3; i++) expect((await postJson(uniqueEmail(), { message: "hi" }, { "cf-connecting-ip": ip })).status).toBe(429);
    // The next hour: the whole day's allowance is still there.
    await db().delete(usageDaily).where(eq(usageDaily.scope, "zero_signup_hour"));
    for (let i = 0; i < getLimits(env).zeroSignupFormsPerIpPerDay; i++) {
      expect((await postJson(uniqueEmail(), { message: "hi" }, { "cf-connecting-ip": ip })).status).toBe(200);
    }
  });

  it("counts a raced first submission once, since only one form was made", async () => {
    mockFetch();
    const address = `race${counter++}@moreno.dev`;
    const results = await Promise.all(Array.from({ length: 4 }, () => postJson(address, { message: "a real question" })));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    const row = await db().select().from(usageDaily).where(and(eq(usageDaily.scope, "zero_signup_hour"), eq(usageDaily.day, hour()))).get();
    expect(row?.emails).toBe(1);
  });

  it("warns the operator once when half the hour's allowance is used, and not before", async () => {
    const http = mockFetch();
    const limit = getLimits(env).zeroSignupFormsPerHour;
    const half = Math.floor(limit / 2);
    const surgeAlerts = () => http.to("alerts.example.com").filter((r) => JSON.stringify(r.body).includes("Surge of new email endpoints"));
    await fill(half - 2);

    expect((await postJson(uniqueEmail(), { message: "hi" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(surgeAlerts()).toHaveLength(0);

    // Several at once cross the halfway mark: exactly one of them warns.
    const results = await Promise.all(Array.from({ length: 4 }, () => postJson(uniqueEmail(), { message: "hi" })));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    await waitFor(async () => surgeAlerts().length > 0);
    await postJson(uniqueEmail(), { message: "hi" });
    await new Promise((r) => setTimeout(r, 100));
    expect(surgeAlerts()).toHaveLength(1);
    const alert = JSON.stringify(surgeAlerts()[0]!.body);
    expect(alert).toContain(`${half} new no-account forms`);
    expect(alert).toContain(String(limit));
    expect(alert).toContain("/app/admin");
  });

  it("counts by clock hour, and the daily cleanup clears old hours", async () => {
    mockFetch();
    const now = Date.now();
    expect(hourKey(Date.UTC(2026, 11, 18, 9, 59))).toBe("2026-12-18T09");
    await db()
      .insert(usageDaily)
      .values([
        { scope: "zero_signup_hour", scopeId: "all", day: hourKey(now - 2 * 3600_000), emails: getLimits(env).zeroSignupFormsPerHour },
        { scope: "zero_signup_hour", scopeId: "all", day: hourKey(now - 200 * 86_400_000), emails: 5 },
      ]);
    // An earlier hour's count doesn't stop this hour.
    expect((await postJson(uniqueEmail(), { message: "hi" })).status).toBe(200);

    await cleanup(env, now);
    const left = await db().select({ day: usageDaily.day }).from(usageDaily).where(eq(usageDaily.scope, "zero_signup_hour")).all();
    expect(left.map((r) => r.day).sort()).toEqual([hourKey(now - 2 * 3600_000), hourKey(now)].sort());
  });
});
