/// <reference types="vite/client" />
import type { SubmitFailure } from "@sendm8/shared";
import { messagesFor } from "@sendm8/shared/i18n";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { emailAddresses, forms, usageDaily } from "../src/db/schema";
import { listSummariesUrl, readUnsubscribeToken, unsubscribeUrl } from "../src/lib/unsubscribe-link";
import { hourKey } from "../src/lib/time";
import { newFormsPausedAlert, newFormsSurgeAlert } from "../src/ops/events";
import { listCapLevel } from "../src/pipeline/limit-warnings";
import { sendListSummaries } from "../src/pipeline/list-summary";
import { sendConfirmationReminders } from "../src/pipeline/zero-signup";
import { api, createForm, createUser, db, mockFetch, postJson, randomIp, signIn, waitFor, type CapturedRequest } from "./helpers";

/**
 * A list is not a form: everything a person reads about one (the owner's emails and pages, a visitor's
 * errors, the team's Discord alerts) says list, sign-up and people, never form, submission or message.
 */

let counter = 0;
const unique = (domain = "wording.dev") => `person${Date.now()}${counter++}@${domain}`;
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const day = 86_400_000;

function signUp(list: string, body: unknown, headers: Record<string, string> = {}, init: RequestInit = {}) {
  return SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), ...headers },
    body: JSON.stringify(body),
    ...init,
  });
}

const createList = (overrides: Partial<typeof forms.$inferInsert> = {}) => createForm({ name: "Waitlist", kind: "list", ...overrides });
const listOf = (owner: string) => db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, "list"))).get();
const page = (path: string, init: RequestInit = {}) => SELF.fetch(`https://sendm8.test${path}`, init);
const post = (path: string, body: Record<string, string> = {}) =>
  page(path, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": randomIp() }, body: new URLSearchParams(body) });
const confirmToken = (email: { text: string }) => email.text.match(/\/confirm\/([\w-]+)/)![1]!;

/** Every address an email was sent to, copied to, or asked to be replied to. */
function recipients(requests: CapturedRequest[]): string[] {
  return requests
    .filter((r) => r.url === "https://api.resend.com/emails")
    .flatMap((r) => [r.body.to, r.body.cc, r.body.bcc, r.body.reply_to].flat())
    .filter((a): a is string => typeof a === "string")
    .map((a) => a.toLowerCase());
}

type Embed = { title: string; description?: string; fields: { name: string; value: string }[]; url?: string };
const alerts = (http: ReturnType<typeof mockFetch>) => http.to("alerts.example.com").map((r) => (r.body as { embeds: Embed[] }).embeds[0]!);
const field = (embed: Embed, name: string) => embed.fields.find((f) => f.name === name)?.value;

/** Today's per-kind alert caps start fresh, so an earlier test's alerts can't mute these. */
async function freshAlerts(...kinds: string[]) {
  for (const kind of kinds) await db().delete(usageDaily).where(and(eq(usageDaily.scope, "ops_alert"), eq(usageDaily.scopeId, kind)));
}

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Discord alerts about lists", () => {
  it("announces a new no-account list as a list, with its /l/ endpoint, masked owner and first site", async () => {
    const http = mockFetch();
    await freshAlerts("list_created", "form_created");
    const owner = unique("owner.dev");
    expect((await signUp(owner, { email: unique() }, { referer: "https://launch-day.dev/", "user-agent": BROWSER_UA })).status).toBe(200);
    const list = (await listOf(owner))!;

    const alert = await waitFor(async () => alerts(http).find((a) => field(a, "List") === `/l/${list.id}`));
    expect(alert.title).toBe("📋 New no-account sign-up list (waiting for confirmation)");
    expect(field(alert, "Owner")).toMatch(/^pe•••@owner\.dev$/);
    expect(field(alert, "First sign-up from")).toBe("launch-day.dev");
    expect(alert.url).toBe(`https://sendm8.test/app/admin/form?id=${list.id}`);
    expect(JSON.stringify(alert)).not.toContain(owner);
    expect(alert.fields.map((f) => f.name)).not.toContain("Form");
    // Not the form alert.
    expect(alerts(http).filter((a) => a.title.includes("email endpoint form"))).toEqual([]);
  });

  it("announces a list made in the dashboard as a list, and a form as a form", async () => {
    const http = mockFetch();
    await freshAlerts("list_created", "form_created");
    const { headers } = await signIn();
    const name = `Beta ${crypto.randomUUID().slice(0, 6)}`;
    const made = await api<{ data: { id: string } }>("/forms", { method: "POST", headers, body: { name, kind: "list" } });
    expect(made.status).toBe(201);
    const alert = await waitFor(async () => alerts(http).find((a) => field(a, "List")?.startsWith(name)));
    expect(alert.title).toBe("📋 New sign-up list");
    expect(field(alert, "List")).toBe(`${name} (/l/${made.body.data.id})`);

    const formName = `Contact ${crypto.randomUUID().slice(0, 6)}`;
    expect((await api("/forms", { method: "POST", headers, body: { name: formName } })).status).toBe(201);
    const formAlert = await waitFor(async () => alerts(http).find((a) => field(a, "Form")?.startsWith(formName)));
    expect(formAlert.title).toBe("📮 New form");
  });

  it("says an abuse report is about a list", async () => {
    const http = mockFetch((req) =>
      req.url.startsWith("https://challenges.cloudflare.com/") ? Response.json({ success: true, action: "sendm8-report", hostname: "sendm8.test" }) : undefined,
    );
    await freshAlerts("abuse_report");
    const list = await createList({ status: "active" });
    const res = await post("/report", { "cf-turnstile-response": "tok", form: `https://sendm8.test/l/${list.id}`, reason: "spam", details: "Signed me up" });
    expect(res.status).toBe(200);
    const alert = await waitFor(async () => alerts(http).find((a) => a.title.includes("abuse report")));
    expect(alert.title).toBe("📣 New abuse report about a sign-up list");
    expect(field(alert, "List")).toBe(`Waitlist (/l/${list.id})`);
  });

  it("splits lists out of the surge and pause alerts, which forms and lists share", async () => {
    const http = mockFetch();
    const at = Date.UTC(2091, 2, 3, 14, 20) + Math.floor(Math.random() * 1000) * day;
    const hour = hourKey(at);
    for (let i = 0; i < 2; i++) await createList({ userId: null, ownerEmail: unique("surge.dev"), createdAt: at });
    await createForm({ userId: null, ownerEmail: unique("surge.dev"), createdAt: at });

    expect(await newFormsSurgeAlert(env, 50, 100, hour, at)).toBe(true);
    expect(await newFormsPausedAlert(env, 100, hour, at)).toBe(true);
    const [surge, paused] = alerts(http);
    expect(surge!.description).toContain("50 new no-account forms and lists were opened");
    expect(field(surge!, "Lists among them")).toBe("2");
    expect(paused!.description).toContain("existing forms and lists, and those in accounts, are unaffected");
    expect(field(paused!, "Lists among them")).toBe("2");
  });
});

describe("a visitor's errors on a list", () => {
  it("are worded for a sign-up, in the visitor's language, with the codes forms use", async () => {
    mockFetch();
    const list = await createList({ status: "active", allowedOrigins: ["my-shop.dev"] });
    const refused = await signUp(list.id, { email: unique() }, { origin: "https://elsewhere.dev" });
    expect(refused.status).toBe(403);
    expect((await refused.json<SubmitFailure>()).error).toEqual({ code: "origin_not_allowed", message: "This list doesn't take sign-ups from this website." });

    const german = await signUp(list.id, { email: unique() }, { origin: "https://elsewhere.dev", "accept-language": "de-DE" });
    expect((await german.json<SubmitFailure>()).error.message).toBe(messagesFor("de").visitorList.origin_not_allowed);

    const tor = await signUp(list.id, { email: unique() }, { origin: "https://my-shop.dev" }, { cf: { country: "T1" } } as RequestInit);
    expect((await tor.json<SubmitFailure>()).error).toEqual({ code: "tor_not_allowed", message: "This list doesn't take sign-ups sent through Tor. Please try again without Tor." });

    // A browser gets a page titled for a sign-up.
    const html = await SELF.fetch(`https://sendm8.test/l/${list.id}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "text/html", origin: "https://elsewhere.dev", "cf-connecting-ip": randomIp() },
      body: new URLSearchParams({ email: unique() }),
    });
    const text = await html.text();
    expect(text).toContain("<title>Sign-up not sent");
    expect(text).not.toMatch(/form doesn|submission/i);

    // Forms read as they always have.
    const form = await createForm({ status: "active", allowedOrigins: ["my-shop.dev"] });
    const formRefused = await postJson(form.id, { message: "hi" }, { origin: "https://elsewhere.dev" });
    expect((await formRefused.json<SubmitFailure>()).error.message).toBe("This form doesn't accept submissions from this website.");
  });

  it("says a too-big sign-up is a sign-up", async () => {
    const list = await createList({ status: "active" });
    const res = await signUp(list.id, { email: unique(), note: "x".repeat(200_000) });
    expect(res.status).toBe(413);
    expect((await res.json<SubmitFailure>()).error.message).toMatch(/^Sign-ups are limited to /);
  });
});

describe("a list owner's confirmation pages", () => {
  async function waitingList(headers: Record<string, string>) {
    const http = mockFetch();
    const owner = unique("owner.dev");
    expect((await signUp(owner, { email: unique() }, headers)).status).toBe(200);
    const confirmation = await waitFor(async () => http.emails().find((e) => e.to[0] === owner));
    return { http, owner, confirmation, token: confirmToken(confirmation) };
  }
  const expire = (email: string) => db().update(emailAddresses).set({ tokenSentAt: Date.now() - day - 60_000 }).where(eq(emailAddresses.email, email));

  it("words a fresh link from what's known: a page, but no claim a script set it up", async () => {
    const { http, owner, confirmation, token } = await waitingList({ referer: "https://launch-day.dev/", "user-agent": BROWSER_UA });
    expect(confirmation.text).toContain("A sign-up form on launch-day.dev keeps its list with sendm8");
    await expire(owner);
    expect((await post(`/confirm/${token}/resend`, { lang: "en" })).status).toBe(200);
    const fresh = await waitFor(async () => http.emails().filter((e) => e.to[0] === owner)[1]);
    expect(fresh.text).toContain("A sign-up form on launch-day.dev keeps its list with sendm8");
    expect(fresh.text).not.toContain("AI assistant or a setup script");
  });

  it("says a script set it up only when the first sign-up named no page", async () => {
    const { http, owner, token } = await waitingList({ "user-agent": "curl/8.7.1" });
    await expire(owner);
    await post(`/confirm/${token}/resend`, { lang: "en" });
    const fresh = await waitFor(async () => http.emails().filter((e) => e.to[0] === owner)[1]);
    expect(fresh.text).toContain("An AI assistant or a setup script has set up a sign-up list");
  });

  it("says the next sign-up brings a fresh link when this one can't", async () => {
    const { owner, token } = await waitingList({ referer: "https://launch-day.dev/" });
    await expire(owner);
    await db().update(forms).set({ status: "paused" }).where(eq(forms.ownerEmail, owner));
    const html = await (await page(`/confirm/${token}`)).text();
    expect(html).toContain("A fresh one is sent with the next sign-up.");
  });

  it("says Not me stopped the list and deleted its sign-ups", async () => {
    const { token } = await waitingList({ referer: "https://launch-day.dev/" });
    const html = await (await post(`/confirm/${token}`, { action: "decline", lang: "en" })).text();
    expect(html).toContain("That sign-up list is stopped");
    expect(html).toContain("The sign-ups it gathered were deleted.");
    expect(html).not.toContain("That form");
  });

  it("says both when Not me stopped a form and a list", async () => {
    const { http, owner } = await waitingList({ referer: "https://launch-day.dev/" });
    await postJson(owner, { message: "A question" }, { referer: "https://launch-day.dev/contact" });
    const before = http.emails().filter((e) => e.to[0] === owner).length;
    // The address already had today's link, so it's the first one that declines both.
    expect(before).toBe(1);
    const token = confirmToken(http.emails().find((e) => e.to[0] === owner)!);
    const html = await (await post(`/confirm/${token}`, { action: "decline", lang: "en" })).text();
    expect(html).toContain("Those forms and sign-up lists are stopped");
  });

  it("asks about the list on the confirmation email's unsubscribe page, and stops it", async () => {
    const { owner } = await waitingList({ referer: "https://launch-day.dev/" });
    const address = (await db().select().from(emailAddresses).where(eq(emailAddresses.email, owner)).get())!;
    const url = await unsubscribeUrl(env, "confirmation", address.id);
    const path = new URL(url).pathname;
    const html = await (await page(path)).text();
    expect(html).toContain("Stop this list?");
    expect(html).toContain("sign-up form keeps its list of sign-ups");
    expect(html).not.toContain("Stop this form?");
    const done = await (await post(path)).text();
    expect(done).toContain("That sign-up list is stopped");
    expect((await listOf(owner))!.status).toBe("disabled");
  });

  it("stops a confirmed list's daily summaries from that same link, and says so", async () => {
    const { owner, token } = await waitingList({ referer: "https://launch-day.dev/" });
    await post(`/confirm/${token}`, { action: "confirm", lang: "en" });
    const address = (await db().select().from(emailAddresses).where(eq(emailAddresses.email, owner)).get())!;
    const path = new URL(await unsubscribeUrl(env, "confirmation", address.id)).pathname;
    expect(await (await page(path)).text()).toContain("Stop the daily summaries?");
    expect(await (await post(path)).text()).toContain("Done. No more daily summaries.");
    expect((await listOf(owner))!.settings.notifyMode).toBe("off");
  });
});

describe("the daily summary's own off switch", () => {
  const digestAt = (hour: number) => Date.UTC(2027, 1, 9, hour, 10);
  function ulidTime(ms: number): string {
    const alphabet = "0123456789abcdefghjkmnpqrstvwxyz";
    let out = "";
    for (let i = 0, n = ms; i < 10; i++, n = Math.floor(n / 32)) out = alphabet[n % 32] + out;
    return out;
  }
  async function listWithSignUps(owner: { userId?: string; ownerEmail?: string }, at: number) {
    const list = await createList({ userId: owner.userId ?? null, ownerEmail: owner.ownerEmail ?? null, status: "active" });
    await signUp(list.id, { email: unique() });
    await env.DB.prepare("UPDATE subscribers SET id = ?1 || substr(id, 11) WHERE list_id = ?2").bind(ulidTime(at), list.id).run();
    return list;
  }

  it("is a signed link for a no-account list, never a List-Unsubscribe header, and turns summaries off and on", async () => {
    const http = mockFetch();
    const hour = getLimits(env).digestHourUtc;
    const owner = unique("owner.dev");
    await db().insert(emailAddresses).values({ id: `addr${Date.now()}${counter++}`, userId: null, email: owner, verifiedAt: Date.now(), createdAt: Date.now() });
    const list = await listWithSignUps({ ownerEmail: owner }, digestAt(hour) - 3_600_000);
    const account = await createUser({ email: unique("owner.dev") });
    await listWithSignUps({ userId: account.id }, digestAt(hour) - 3_600_000);

    await sendListSummaries(env, digestAt(hour));
    const summary = http.requests.find((r) => r.url === "https://api.resend.com/emails" && r.body.to[0] === owner)!.body;
    const stopUrl = await listSummariesUrl(env, list.id);
    expect(summary.text).toContain(`Stop these summaries: ${stopUrl}`);
    expect(summary.html).toContain(stopUrl);
    expect(summary.headers?.["List-Unsubscribe"]).toBeUndefined();
    // A list in an account is turned off in the dashboard, so its summary has no such link.
    const accountSummary = http.requests.find((r) => r.url === "https://api.resend.com/emails" && r.body.to[0] === account.email)!.body;
    expect(accountSummary.text).not.toContain("Stop these summaries");

    expect(await readUnsubscribeToken(env, stopUrl.split("/unsubscribe/")[1]!)).toEqual({ kind: "list", listId: list.id });
    const path = new URL(stopUrl).pathname;
    // Opening it changes nothing.
    expect(await (await page(path)).text()).toContain("Stop daily summaries for Waitlist?");
    expect((await listOf(owner))!.settings.notifyMode).toBeUndefined();

    const off = await (await post(path)).text();
    expect(off).toContain("Daily summaries for Waitlist are off.");
    expect((await listOf(owner))!.settings.notifyMode).toBe("off");
    const on = await (await post(path, { summaries: "on" })).text();
    expect(on).toContain("Daily summaries for Waitlist are back on.");
    expect((await listOf(owner))!.settings.notifyMode).toBeUndefined();

    // Once the list is in an account, the link points to the dashboard and changes nothing.
    await db().update(forms).set({ userId: account.id }).where(eq(forms.id, list.id));
    expect(await (await post(path)).text()).toContain("This list is in an account now.");
    expect((await listOf(owner))!.settings.notifyMode).toBeUndefined();
  });
});

describe("the reminder for a list nobody confirmed", () => {
  it("goes once to the owner, in a list's words, when people signed up from a real website", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const person = unique("people.dev");
    await signUp(owner, { email: person }, { referer: "https://waitlist-launch.dev/", "user-agent": BROWSER_UA });
    await waitFor(async () => http.emails().find((e) => e.to[0] === owner));
    // A list fed only by a script is never reminded.
    const scripted = unique("owner.dev");
    await signUp(scripted, { email: unique() });
    await waitFor(async () => http.emails().find((e) => e.to[0] === scripted));
    await db()
      .update(emailAddresses)
      .set({ tokenSentAt: Date.now() - 4 * day })
      .where(like(emailAddresses.email, "%@owner.dev"));

    await sendConfirmationReminders(env);
    const mine = http.emails().filter((e) => e.subject?.startsWith("Still waiting"));
    const toOwner = mine.find((e) => e.to[0] === owner)!;
    expect(toOwner.subject).toBe("Still waiting: 1 sign-up on waitlist-launch.dev");
    expect(toOwner.text).toContain("whether a sign-up list on waitlist-launch.dev belongs to");
    expect(toOwner.text).toContain(`keeps at most ${getLimits(env).subscribersPerUnconfirmedList} people`);
    expect(toOwner.text).toContain("only reminder");
    // "Sign-up form" is the box on the owner's site; nothing else here is a form or a message.
    expect(toOwner.text.replace(/sign-up form/gi, "")).not.toMatch(/form|message|submission/i);
    expect(toOwner.headers["List-Unsubscribe"]).toMatch(/\/unsubscribe\/confirmation\./);
    expect(mine.find((e) => e.to[0] === scripted)).toBeUndefined();

    // Never twice.
    await sendConfirmationReminders(env);
    expect(http.emails().filter((e) => e.to[0] === owner && e.subject?.startsWith("Still waiting"))).toHaveLength(1);
    expect(recipients(http.requests)).not.toContain(person);
  });
});

describe("the warning before a list is full", () => {
  it("asks for 80% and for full, exactly once each", () => {
    expect(listCapLevel(799, 1000)).toBeNull();
    expect(listCapLevel(800, 1000)).toBe(80);
    expect(listCapLevel(801, 1000)).toBeNull();
    expect(listCapLevel(1000, 1000)).toBe(100);
    expect(listCapLevel(5, 0)).toBeNull();
  });

  it("tells an account's owner when a list is nearly full and when it's full, once a month each", async () => {
    const http = mockFetch();
    const owner = await createUser({ email: unique("owner.dev") });
    const cap = getLimits(env).subscribersPerList;
    const list = await createList({ userId: owner.id, name: "Beta waitlist", status: "active", subscriberCount: Math.ceil(cap * 0.8) - 1 });
    const person = unique("people.dev");
    await signUp(list.id, { email: person });
    const near = await waitFor(async () => http.emails().find((e) => e.to[0] === owner.email && e.subject === "Beta waitlist is nearly full"));
    expect(near.text).toContain(`can hold ${cap.toLocaleString("en")}`);
    expect(near.text).toContain("Export the list");

    // Back under the line and over it again: not twice in a month.
    await db().update(forms).set({ subscriberCount: Math.ceil(cap * 0.8) - 1 }).where(eq(forms.id, list.id));
    await signUp(list.id, { email: unique("people.dev") });
    await db().update(forms).set({ subscriberCount: cap - 1 }).where(eq(forms.id, list.id));
    await signUp(list.id, { email: unique("people.dev") });
    await waitFor(async () => http.emails().find((e) => e.subject === "Beta waitlist is full"));
    await new Promise((r) => setTimeout(r, 50));
    expect(http.emails().filter((e) => e.subject === "Beta waitlist is nearly full")).toHaveLength(1);
    expect(recipients(http.requests)).not.toContain(person);
    // And the next person is turned away, as the email said.
    expect((await signUp(list.id, { email: unique("people.dev") })).status).toBe(409);
  });

  it("tells a no-account owner that signing in lifts the cap, and tells the team", async () => {
    const http = mockFetch();
    await freshAlerts("list_near_cap");
    const owner = unique("owner.dev");
    await db().insert(emailAddresses).values({ id: `addr${Date.now()}${counter++}`, userId: null, email: owner, verifiedAt: Date.now(), createdAt: Date.now() });
    const cap = getLimits(env).subscribersPerUnclaimedList;
    const list = await createList({ userId: null, ownerEmail: owner, name: `List for ${owner}`, status: "active", subscriberCount: cap - 1 });
    await signUp(list.id, { email: unique("people.dev") }, { referer: "https://launch-day.dev/" });

    const full = await waitFor(async () => http.emails().find((e) => e.to[0] === owner));
    expect(full.subject).toBe(`List for ${owner} is full`);
    expect(full.text).toContain(`Sign in with ${owner}`);
    expect(full.text).toContain(`can hold ${getLimits(env).subscribersPerList.toLocaleString("en")} people`);
    const alert = await waitFor(async () => alerts(http).find((a) => field(a, "List") === `/l/${list.id}`));
    expect(alert.title).toBe("📋 No-account sign-up list is full");
    expect(field(alert, "People")).toBe(`${cap} of ${cap}`);
    expect(field(alert, "Site")).toBe("launch-day.dev");
    expect(JSON.stringify(alert)).not.toContain(owner);
  });
});

describe("the owner API", () => {
  it("says forms and lists share the cap when a list is refused", async () => {
    const owner = await createUser();
    const { headers } = await signIn(owner.id);
    for (let i = 0; i < getLimits(env).maxFormsPerUser; i++) await createForm({ userId: owner.id });
    const res = await api<{ error: { code: string; message: string } }>("/forms", { method: "POST", headers, body: { name: "One more", kind: "list" } });
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: "form_limit_reached", message: `You can have up to ${getLimits(env).maxFormsPerUser} forms and lists in all.` });
  });
});
