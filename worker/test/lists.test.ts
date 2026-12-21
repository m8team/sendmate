/// <reference types="vite/client" />
import type { FormDto, ListSignUpSuccess, Page, SubmitFailure, SubscriberDto } from "@sendm8/shared";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { channels, emailAddresses, forms, subscribers, usageDaily } from "../src/db/schema";
import { sendListSummaries } from "../src/pipeline/list-summary";
import { claimFormsForAddresses } from "../src/pipeline/zero-signup";
import { api, createForm, createUser, db, listSubmissions, mockFetch, postJson, randomIp, signIn, waitFor, type CapturedRequest } from "./helpers";

let counter = 0;
const unique = (domain = "lists.dev") => `person${Date.now()}${counter++}@${domain}`;
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";

function signUp(list: string, body: unknown, headers: Record<string, string> = {}) {
  return SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), ...headers },
    body: JSON.stringify(body),
  });
}

function signUpForm(list: string, body: Record<string, string>, headers: Record<string, string> = {}) {
  return SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    redirect: "manual",
    // As a browser sends a form: anything that doesn't ask for a page gets JSON.
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "text/html,application/xhtml+xml", "cf-connecting-ip": randomIp(), ...headers },
    body: new URLSearchParams(body),
  });
}

const count = (list: string) => SELF.fetch(`https://sendm8.test/l/${list}/count`);

async function createList(overrides: Partial<typeof forms.$inferInsert> = {}) {
  return createForm({ name: "Waitlist", kind: "list", ...overrides });
}

const rowsOf = (listId: string) => db().select().from(subscribers).where(eq(subscribers.listId, listId)).orderBy(subscribers.position).all();
const listRow = (id: string) => db().select().from(forms).where(eq(forms.id, id)).get();

/** Every address an email was sent to, copied to, or asked to be replied to. */
function recipients(requests: CapturedRequest[]): string[] {
  return requests
    .filter((r) => r.url === "https://api.resend.com/emails")
    .flatMap((r) => [r.body.to, r.body.cc, r.body.bcc, r.body.reply_to].flat())
    .filter((a): a is string => typeof a === "string")
    .map((a) => a.toLowerCase());
}

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("signing up to a list in an account", () => {
  it("answers with each person's place and the list's size, and a repeat gets its old place", async () => {
    const list = await createList();
    const first = await signUp(list.id, { email: "Ana.Lima@Gmail.com", name: "Ana" });
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ ok: true, position: 1, count: 1 });
    expect(await (await signUp(list.id, { email: unique() })).json()).toMatchObject({ position: 2, count: 2 });

    // The same Gmail inbox, spelled another way: a success that changes nothing.
    const again = await signUp(list.id, { email: "analima+launch@gmail.com", name: "Someone else" });
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ ok: true, position: 1, count: 2 });

    const rows = await rowsOf(list.id);
    expect(rows.map((r) => [r.position, r.email, r.name])).toEqual([
      [1, "Ana.Lima@Gmail.com", "Ana"],
      [2, rows[1]!.email, null],
    ]);
    expect((await listRow(list.id))!.subscriberCount).toBe(2);
  });

  it("keeps a consent record and a few size-capped fields, and never a password or card number", async () => {
    const list = await createList();
    const res = await signUp(
      list.id,
      {
        email: "kim@studio.dev",
        name: "Kim",
        company: "Studio",
        password: "hunter2",
        notes: "x".repeat(2_000),
        _consent: "Yes, email me about the launch.",
        _subject: "ignored",
        ...Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`extra${i}`, `v${i}`])),
      },
      { referer: "https://studio.dev/launch", "user-agent": BROWSER_UA },
    );
    expect(res.status).toBe(200);
    const [row] = await rowsOf(list.id);
    expect(row!.consent).toBe("Yes, email me about the launch.");
    expect(row!.source).toBe("https://studio.dev/launch");
    expect(row!.ipHash).toMatch(/^[0-9a-f]+$/);
    expect(row!.inbox).toBe("kim@studio.dev");
    expect(row!.fields.password).toBeUndefined();
    expect(row!.fields.notes).toHaveLength(500);
    expect(Object.keys(row!.fields)).toHaveLength(10);
    expect(row!.fields.company).toBe("Studio");
  });

  it("takes a plain HTML form, sends the browser to its thank-you page with its place, and follows _next", async () => {
    const list = await createList();
    const res = await signUpForm(list.id, { EMAIL: "jo@studio.dev" }, { referer: "https://studio.dev/" });
    expect(res.status).toBe(303);
    const thanks = new URL(res.headers.get("location")!);
    expect(thanks.pathname).toBe("/thanks");
    expect(thanks.searchParams.get("list")).toBe("1");
    expect(thanks.searchParams.get("n")).toBe("1");
    expect(thanks.searchParams.get("back")).toBe("https://studio.dev/");

    const next = await signUpForm(list.id, { email: "lee@studio.dev", _next: "https://studio.dev/welcome" }, { referer: "https://studio.dev/" });
    expect(next.headers.get("location")).toBe("https://studio.dev/welcome");
    // Not to another site: sendm8 isn't an open redirect.
    const elsewhere = await signUpForm(list.id, { email: "max@studio.dev", _next: "https://evil.example/" }, { referer: "https://studio.dev/" });
    expect(new URL(elsewhere.headers.get("location")!).pathname).toBe("/thanks");
  });

  it("checks a test sign-up and adds nobody, by field or by header", async () => {
    const list = await createList();
    await signUp(list.id, { email: "jo@studio.dev" });
    for (const [body, headers] of [
      [{ email: "lee@studio.dev", _test: 1 }, {}],
      [{ email: "lee@studio.dev" }, { "x-sendm8-test": "1" }],
    ] as const) {
      const res = await signUp(list.id, body, headers);
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ ok: true, test: true, position: 2, count: 1 });
    }
    // A test is still checked like a real sign-up.
    expect((await signUp(list.id, { email: "not-an-address", _test: 1 })).status).toBe(422);
    expect(await rowsOf(list.id)).toHaveLength(1);
    expect((await listRow(list.id))!.subscriberCount).toBe(1);

    // To an address that has no list yet, a test doesn't create one, so nobody is emailed.
    const none = await signUp("owner@newstudio.dev", { email: "lee@studio.dev", _test: 1 });
    expect(await none.json()).toMatchObject({ ok: true, test: true, position: 1, count: 0 });
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, "owner@newstudio.dev")).all()).toHaveLength(0);
  });

  it("tells a test sign-up the place a real one would get once someone has been removed", async () => {
    const list = await createList();
    await signUp(list.id, { email: "jo@studio.dev" });
    await signUp(list.id, { email: "lee@studio.dev" });
    await db().delete(subscribers).where(and(eq(subscribers.listId, list.id), eq(subscribers.email, "jo@studio.dev")));
    await db().update(forms).set({ subscriberCount: 1 }).where(eq(forms.id, list.id));

    const test = await signUp(list.id, { email: "max@studio.dev", _test: 1 });
    expect(await test.json()).toMatchObject({ test: true, position: 3, count: 1 });
    const real = await signUp(list.id, { email: "max@studio.dev" });
    expect(await real.json()).toMatchObject({ position: 3, count: 2 });
  });

  it("asks for an address someone keeps, by field", async () => {
    const list = await createList();
    const cases: [unknown, string][] = [
      [{ name: "No address" }, "email_required"],
      [{ email: "not-an-address" }, "invalid_email"],
      [{ email: "temp@yopmail.com" }, "disposable_email"],
    ];
    for (const [body, code] of cases) {
      const res = await signUp(list.id, body);
      expect(res.status).toBe(422);
      const failure = await res.json<SubmitFailure>();
      expect(failure.errors?.[0]).toMatchObject({ field: "email", code });
    }
    // A browser that reads another language gets the message in it.
    const german = await signUp(list.id, { email: "temp@yopmail.com" }, { "accept-language": "de" });
    expect((await german.json<SubmitFailure>()).error.message).toContain("yopmail.com");
    expect(await rowsOf(list.id)).toHaveLength(0);
  });

  it("pretends a honeypot hit went in, and stores nothing", async () => {
    const list = await createList({ settings: { honeypotField: "website" } });
    for (const body of [
      { email: "bot@spam.dev", _gotcha: "x" },
      { email: "bot2@spam.dev", website: "https://spam.dev" },
    ]) {
      const res = await signUp(list.id, body);
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ ok: true, position: 1 });
    }
    expect(await rowsOf(list.id)).toHaveLength(0);
  });

  it("follows the list's allowed sites, pause and the blocklists", async () => {
    const list = await createList({ allowedOrigins: ["studio.dev"] });
    expect((await signUp(list.id, { email: unique() }, { origin: "https://other.dev" })).status).toBe(403);
    expect((await signUp(list.id, { email: unique() }, { origin: "https://studio.dev" })).status).toBe(200);

    const paused = await createList({ status: "paused" });
    const res = await signUp(paused.id, { email: unique() });
    expect(res.status).toBe(423);
    expect((await res.json<SubmitFailure>()).error.code).toBe("list_paused");

    const open = await createList();
    await env.DB.prepare("INSERT INTO blocklist (type, value, created_at) VALUES ('email_domain', 'blocked-signups.dev', 0)").run();
    expect((await signUp(open.id, { email: "a@blocked-signups.dev" })).status).toBe(403);
    expect(await rowsOf(open.id)).toHaveLength(0);
  });

  it("refuses new sign-ups at the list's cap, and still gives people already on it their place", async () => {
    const list = await createList();
    await signUp(list.id, { email: "early@studio.dev" });
    await db().update(forms).set({ subscriberCount: getLimits(env).subscribersPerList }).where(eq(forms.id, list.id));

    const late = await signUp(list.id, { email: "late@studio.dev" });
    expect(late.status).toBe(409);
    expect((await late.json<SubmitFailure>()).error.code).toBe("list_full");
    expect(await (await signUp(list.id, { email: "early@studio.dev" })).json()).toMatchObject({ ok: true, position: 1 });
    expect(await rowsOf(list.id)).toHaveLength(1);
  });

  it("keeps form endpoints and list endpoints apart", async () => {
    const list = await createList();
    const form = await createForm();
    const toList = await postJson(list.id, { email: "a@studio.dev", message: "hi" });
    expect(toList.status).toBe(404);
    expect((await toList.json<SubmitFailure>()).error.message).toContain(`/l/${list.id}`);
    expect(await listSubmissions(list.id)).toHaveLength(0);

    const toForm = await signUp(form.id, { email: "a@studio.dev" });
    expect(toForm.status).toBe(404);
    expect((await toForm.json<SubmitFailure>()).error.message).toContain(`/f/${form.id}`);
  });
});

describe("the public count", () => {
  it("is open to any site, cached, and only there for confirmed lists", async () => {
    const list = await createList();
    await signUp(list.id, { email: unique() });
    const res = await count(list.id);
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await res.json()).toEqual({ ok: true, count: 1 });

    // Served from the cache: the database isn't asked again within the minute.
    await db().update(forms).set({ subscriberCount: 99 }).where(eq(forms.id, list.id));
    await new Promise((r) => setTimeout(r, 50));
    expect(await (await count(list.id)).json()).toEqual({ ok: true, count: 1 });

    const waiting = await createList({ userId: null, ownerEmail: unique(), status: "pending_confirmation" });
    expect((await count(waiting.id)).status).toBe(404);
    expect((await count((await createForm()).id)).status).toBe(404);
  });
});

describe("a list with no account", () => {
  it("starts on the first sign-up, emails only its owner, and keeps sign-ups while it waits", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const people = [unique("people.dev"), unique("people.dev")];

    const first = await signUp(owner, { email: people[0] }, { referer: "https://launch.dev/", "user-agent": BROWSER_UA });
    expect(first.status).toBe(200);
    const body = await first.json<ListSignUpSuccess>();
    expect(body).toMatchObject({ ok: true, position: 1, count: 1, pending: "confirmation" });
    expect(body.message).toMatch(/^Signed up\. The list goes live once the owner confirms/);
    // Under /l/, like the list; it answers, as an older /f/status/ link to the same list still does.
    expect(body.status_url).toMatch(/^https:\/\/sendm8\.test\/l\/status\//);
    for (const link of [body.status_url!, body.status_url!.replace("/l/status/", "/f/status/")]) {
      expect(await (await SELF.fetch(link)).json()).toMatchObject({ status: "pending", confirmation_bounced: false });
    }

    const list = await db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, "list"))).get();
    expect(list).toMatchObject({ kind: "list", status: "pending_confirmation", userId: null, name: `List for ${owner}` });

    const confirmation = await waitFor(async () => http.emails().find((e) => e.to[0] === owner));
    expect(confirmation.subject).toBe("Confirm your sign-up list on launch.dev");
    expect(confirmation.text).toContain("sendm8 never emails the people on your list");
    expect(confirmation.text).toContain(`/l/${list!.id}`);

    expect(await (await signUp(owner, { email: people[1] })).json()).toMatchObject({ position: 2, pending: "confirmation" });
    expect(await rowsOf(list!.id)).toHaveLength(2);
    // A form for the same address is a separate endpoint.
    await postJson(owner, { message: "A question" });
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, owner)).all()).toHaveLength(2);
    await new Promise((r) => setTimeout(r, 50));
    expect(recipients(http.requests).filter((a) => people.includes(a))).toEqual([]);
  });

  it("asks on the confirm page whether the list is theirs, and makes it live without an email channel", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    await signUp(owner, { email: unique() }, { referer: "https://launch.dev/" });
    const token = (await waitFor(async () => http.emails().find((e) => e.to[0] === owner))).text.match(/\/confirm\/([\w-]+)/)![1]!;

    const page = await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text();
    expect(page).toContain("Is this list yours?");
    const done = await SELF.fetch(`https://sendm8.test/confirm/${token}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ action: "confirm" }),
    });
    expect(await done.text()).toContain("Your list is live.");

    const list = (await db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, "list"))).get())!;
    expect(list.status).toBe("active");
    expect(await db().select().from(channels).where(eq(channels.formId, list.id)).all()).toEqual([]);
    expect(await (await count(owner)).json()).toEqual({ ok: true, count: 1 });
    // Once confirmed, a sign-up says nothing about confirmation.
    expect(await (await signUp(owner, { email: unique() })).json()).toEqual({ ok: true, position: 2, count: 2 });
  });

  it("deletes the sign-ups when the owner says Not me", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    await signUp(owner, { email: unique() });
    const token = (await waitFor(async () => http.emails().find((e) => e.to[0] === owner))).text.match(/\/confirm\/([\w-]+)/)![1]!;
    await SELF.fetch(`https://sendm8.test/confirm/${token}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ action: "decline" }),
    });
    const list = (await db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, "list"))).get())!;
    expect(list).toMatchObject({ status: "disabled", subscriberCount: 0 });
    expect(await rowsOf(list.id)).toHaveLength(0);
    expect((await signUp(owner, { email: unique() })).status).toBe(410);
  });

  it("takes only so many sign-ups before its owner confirms", async () => {
    mockFetch();
    const owner = unique("owner.dev");
    await signUp(owner, { email: unique() });
    const list = (await db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, "list"))).get())!;
    await db().update(forms).set({ subscriberCount: getLimits(env).subscribersPerUnconfirmedList }).where(eq(forms.id, list.id));
    const res = await signUp(owner, { email: unique() });
    expect(res.status).toBe(429);
    expect((await res.json<SubmitFailure>()).error.code).toBe("list_waiting");
  });

  it("refuses owner addresses nobody can confirm from", async () => {
    for (const owner of ["me@yopmail.com", "me@example.com", "team@sendm8.test"]) {
      expect((await signUp(owner, { email: unique() })).status, owner).toBe(400);
    }
  });
});

/**
 * The rule the product rests on: sendm8 never emails anyone on a list. A sign-up names an address someone
 * typed into a form, and in Dec 2026 such addresses were used to make sendm8 email strangers. So no path,
 * from the first sign-up to a no-account list through confirming, claiming, the daily summary and "Not me",
 * may send an email to, copy, or set reply-to an address that signed up.
 */
describe("no email to a subscriber", () => {
  it("never sends one, at any step of a list's life", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const people: string[] = [];
    const join = async (list: string, headers: Record<string, string> = {}) => {
      const email = unique("subscriber.dev");
      people.push(email);
      expect((await signUp(list, { email, name: "Sam", _replyto: email, _cc: email }, { "user-agent": BROWSER_UA, ...headers })).status).toBe(200);
    };

    // A no-account list, while it waits, then confirmed.
    await join(owner, { referer: "https://launch.dev/" });
    await join(owner);
    const token = (await waitFor(async () => http.emails().find((e) => e.to[0] === owner))).text.match(/\/confirm\/([\w-]+)/)![1]!;
    await SELF.fetch(`https://sendm8.test/confirm/${token}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ action: "confirm" }),
    });
    await join(owner);

    // A list in an account.
    const user = await createUser();
    const list = await createList({ userId: user.id });
    await join(list.id);

    // The daily summary, for both owners.
    const now = Date.UTC(2026, 11, 20, getLimits(env).digestHourUtc, 5);
    await env.DB.prepare("UPDATE subscribers SET id = ?1 || substr(id, 11) WHERE list_id IN (SELECT id FROM forms WHERE kind = 'list')")
      .bind(ulidTime(now - 3_600_000))
      .run();
    expect(await sendListSummaries(env, now)).toBeGreaterThan(0);

    // Signing in claims the no-account list.
    const claimer = await createUser();
    await claimFormsForAddresses(env, claimer.id, [owner]);
    await join(owner);

    await new Promise((r) => setTimeout(r, 100));
    const sentTo = recipients(http.requests);
    expect(sentTo.length).toBeGreaterThan(0);
    expect(sentTo).toContain(owner);
    expect(sentTo.filter((a) => people.includes(a))).toEqual([]);
    // Nor did anything reach a subscriber any other way (a webhook, a channel).
    expect(http.requests.filter((r) => people.some((p) => (r.rawBody ?? "").toLowerCase().includes(p)))).toEqual([]);
  });
});

/** The Worker's own source, as text. */
const sources = import.meta.glob("../src/**/*.ts", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

describe("no code path from a subscriber's address to the email sender", () => {
  /** Modules that may both handle subscriber rows and send email, because they never read a subscriber's address. */
  // limit-warnings.ts reads only the page a list's latest sign-up came from (subscribers.source), for its cap warning.
  const MAY_SEND = ["../src/pipeline/zero-signup.ts", "../src/pipeline/list-summary.ts", "../src/pipeline/limit-warnings.ts"];
  const SENDS = /from "(\.\.\/)+email\/(sender|resend)"|from "\.\/(sender|resend)"/;
  const READS_ADDRESS = /subscribers\.email\b|\bs\.email\b|subscribers\.\*|SELECT \* FROM subscribers/i;

  it("keeps modules that send email away from subscriber addresses", () => {
    const touching = Object.entries(sources).filter(([, text]) => /\bsubscribers\b/.test(text));
    expect(touching.map(([file]) => file)).toContain("../src/routes/lists.ts");
    for (const [file, text] of touching) {
      if (!SENDS.test(text)) continue;
      expect(MAY_SEND, `${file} handles subscribers and imports the email sender`).toContain(file);
      expect(READS_ADDRESS.test(text), `${file} sends email and reads a subscriber's address`).toBe(false);
    }
    // The sign-up route itself never imports a sender.
    expect(SENDS.test(sources["../src/routes/lists.ts"]!)).toBe(false);
  });
});

/** The ULID time prefix for `ms`, lowercased like the Worker's ids. */
function ulidTime(ms: number): string {
  const alphabet = "0123456789abcdefghjkmnpqrstvwxyz";
  let out = "";
  for (let i = 0, n = ms; i < 10; i++, n = Math.floor(n / 32)) out = alphabet[n % 32] + out;
  return out;
}

describe("the daily summary", () => {
  const digestDay = (hour: number) => Date.UTC(2027, 0, 5, hour, 10);

  async function listWithSignUps(owner: { userId?: string; ownerEmail?: string }, n: number, at: number) {
    const list = await createList({ userId: owner.userId ?? null, ownerEmail: owner.ownerEmail ?? null, name: "Launch waitlist", status: "active" });
    for (let i = 0; i < n; i++) await signUp(list.id, { email: unique() });
    await env.DB.prepare("UPDATE subscribers SET id = ?1 || substr(id, 11) WHERE list_id = ?2").bind(ulidTime(at), list.id).run();
    return list;
  }

  it("tells the owner how many signed up, once a day, and only from the digest hour", async () => {
    const http = mockFetch();
    const user = await createUser({ email: unique("owner.dev") });
    const hour = getLimits(env).digestHourUtc;
    await listWithSignUps({ userId: user.id }, 3, digestDay(hour) - 2 * 3_600_000);

    expect(await sendListSummaries(env, digestDay(hour - 1))).toBe(0);
    expect(await sendListSummaries(env, digestDay(hour))).toBe(1);
    expect(await sendListSummaries(env, digestDay(hour + 1))).toBe(0);

    const [email] = http.emails().filter((e) => e.to[0] === user.email);
    expect(email.subject).toBe("Your sendm8 lists: 3 new sign-ups");
    expect(email.text).toContain("Launch waitlist: 3 new, 3 in all");
    expect(email.text).toContain("sendm8 never emails the people on your list");
    // Its link opens the Lists page, not the forms.
    expect(email.text).toContain(`${env.APP_URL}/app/lists`);
    expect(email.html).toContain(`href="${env.APP_URL}/app/lists"`);
  });

  it("goes to a confirmed no-account owner, and not when the owner turned it off", async () => {
    const http = mockFetch();
    const hour = getLimits(env).digestHourUtc;
    const owner = unique("owner.dev");
    await db().insert(emailAddresses).values({ id: `addr${counter++}`, userId: null, email: owner, verifiedAt: Date.now(), createdAt: Date.now() });
    await listWithSignUps({ ownerEmail: owner }, 2, digestDay(hour) - 3_600_000);
    const quiet = await createUser({ email: unique("owner.dev") });
    const off = await listWithSignUps({ userId: quiet.id }, 2, digestDay(hour) - 3_600_000);
    await db().update(forms).set({ settings: { notifyMode: "off" } }).where(eq(forms.id, off.id));

    await sendListSummaries(env, digestDay(hour));
    const sent = http.emails();
    expect(sent.find((e) => e.to[0] === owner)?.text).toContain(`Sign in with ${owner}`);
    expect(sent.find((e) => e.to[0] === quiet.email)).toBeUndefined();
  });
});

describe("the owner's tools", () => {
  type Subscribers = Page<SubscriberDto> & { total: number };

  async function ownList() {
    const session = await signIn();
    const created = await api<{ data: FormDto }>("/forms", { method: "POST", body: { name: "Launch", kind: "list" }, headers: session.headers });
    expect(created.status).toBe(201);
    return { session, list: created.body.data };
  }

  it("makes a list in the dashboard, shown apart from forms with its endpoint and size", async () => {
    const { session, list } = await ownList();
    expect(list).toMatchObject({ kind: "list", status: "active", endpoint: `https://sendm8.test/l/${list.id}`, subscriberCount: 0 });
    await signUp(list.id, { email: unique() });
    const all = await api<{ data: FormDto[] }>("/forms", { headers: session.headers });
    expect(all.body.data.find((f) => f.id === list.id)).toMatchObject({ kind: "list", subscriberCount: 1 });
    // Lists send nothing on a sign-up, so they take no channels.
    const channel = await api(`/forms/${list.id}/channels`, { method: "POST", body: { type: "webhook", url: "https://hooks.example.com/x" }, headers: session.headers });
    expect(channel.status).toBe(409);
  });

  it("pages through people newest first and finds them by address", async () => {
    const { session, list } = await ownList();
    const emails = ["ana@one.dev", "bo@two.dev", "cy@one.dev"];
    for (const email of emails) await signUp(list.id, { email, name: email.split("@")[0], _consent: "Launch news" }, { referer: "https://one.dev/" });

    const first = await api<Subscribers>(`/lists/${list.id}/subscribers?limit=2`, { headers: session.headers });
    expect(first.body.total).toBe(3);
    expect(first.body.data.map((s) => s.email)).toEqual(["cy@one.dev", "bo@two.dev"]);
    expect(first.body.data[0]).toEqual({ id: expect.any(String), email: "cy@one.dev", name: "cy", fields: {}, position: 3, createdAt: expect.any(Number), consent: "Launch news", source: "https://one.dev/" });
    const second = await api<Subscribers>(`/lists/${list.id}/subscribers?limit=2&cursor=${first.body.nextCursor}`, { headers: session.headers });
    expect(second.body.data.map((s) => s.email)).toEqual(["ana@one.dev"]);
    expect(second.body.nextCursor).toBeNull();

    const found = await api<Subscribers>(`/lists/${list.id}/subscribers?q=ONE.DEV`, { headers: session.headers });
    expect(found.body.data.map((s) => s.email)).toEqual(["cy@one.dev", "ana@one.dev"]);
  });

  it("removes one person, or whoever signed up with an address, and keeps the count right", async () => {
    const { session, list } = await ownList();
    for (const email of ["ana@one.dev", "Bo.Lee@gmail.com", "cy@one.dev"]) await signUp(list.id, { email });
    const { body } = await api<Subscribers>(`/lists/${list.id}/subscribers`, { headers: session.headers });

    expect((await api(`/lists/${list.id}/subscribers/${body.data[0]!.id}`, { method: "DELETE", headers: session.headers })).status).toBe(204);
    expect((await api(`/lists/${list.id}/subscribers/${body.data[0]!.id}`, { method: "DELETE", headers: session.headers })).status).toBe(404);
    // An erasure request quoting another spelling of the same inbox still finds them.
    const removed = await api<{ data: { removed: number } }>(`/lists/${list.id}/remove`, { method: "POST", body: { email: "boleE+news@gmail.com" }, headers: session.headers });
    expect(removed.body.data.removed).toBe(1);
    expect((await api<{ data: { removed: number } }>(`/lists/${list.id}/remove`, { method: "POST", body: { email: "nobody@one.dev" }, headers: session.headers })).body.data.removed).toBe(0);

    expect((await rowsOf(list.id)).map((r) => r.email)).toEqual(["ana@one.dev"]);
    expect((await listRow(list.id))!.subscriberCount).toBe(1);
    // A new sign-up takes the place after the highest one left.
    expect(await (await signUp(list.id, { email: "dee@one.dev" })).json()).toEqual({ ok: true, position: 2, count: 2 });
  });

  it("exports the whole list as CSV with the consent record", async () => {
    const { session, list } = await ownList();
    await signUp(list.id, { email: "ana@one.dev", name: "Ana", plan: "pro", _consent: "Yes, launch news" }, { referer: "https://one.dev/" });
    await signUp(list.id, { email: "bo@two.dev", company: "=HYPERLINK()" });
    const res = await api<string>(`/lists/${list.id}/export`, { headers: session.headers });
    expect(res.res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    const lines = res.body.trim().split("\r\n");
    expect(lines[0]).toBe("email,name,plan,company,signed_up_at,consent,source");
    expect(lines[1]).toMatch(/^ana@one\.dev,Ana,pro,,\d{4}-.+Z,"Yes, launch news",https:\/\/one\.dev\/$/);
    // Spreadsheet formulas are defused.
    expect(lines[2]).toContain("'=HYPERLINK()");
  });

  it("deletes everyone on a list with the list, and keeps other people's lists out of reach", async () => {
    const { session, list } = await ownList();
    await signUp(list.id, { email: unique() });
    const stranger = await signIn();
    expect((await api(`/lists/${list.id}/subscribers`, { headers: stranger.headers })).status).toBe(404);
    expect((await api(`/lists/${list.id}/export`, { headers: stranger.headers })).status).toBe(404);
    const form = await api<{ data: FormDto }>("/forms", { method: "POST", body: { name: "Contact" }, headers: session.headers });
    expect((await api(`/lists/${form.body.data.id}/subscribers`, { headers: session.headers })).status).toBe(404);

    expect((await api(`/forms/${list.id}`, { method: "DELETE", headers: session.headers })).status).toBe(204);
    expect(await rowsOf(list.id)).toEqual([]);
  });
});
