import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEARD_FROM_AI_NAMES, HEARD_FROM_CHOICES, type MeDto } from "@sendm8/shared";
import { emailAddresses, usageDaily, user, userSettings } from "../src/db/schema";
import { issueHeardFromTicket, shouldAskHeardFrom } from "../src/pipeline/heard-from-page";
import { OPEN_DASHBOARD_COOKIE } from "../src/pipeline/open-dashboard";
import { api, createUser, db, mockFetch, postJson, sessionCookieFrom, signIn, waitFor } from "./helpers";

/**
 * "How did you hear about sendm8?" on the page after confirming a no-account form (pipeline/heard-from-page.ts).
 */

type Http = ReturnType<typeof mockFetch>;

let counter = 0;
const unique = (domain = "heard-from.dev") => `owner${Date.now()}${counter++}@${domain}`;
const ORIGIN = "https://sendm8.test";

async function confirmLink(http: Http, email: string) {
  // A longer word each time: numbers alone don't make a text different (src/pipeline/same-text.ts).
  const res = await postJson(email, { message: `Hell${"o".repeat(counter)}` });
  expect(res.status).toBeLessThan(300);
  const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email && /\/confirm\//.test(e.text)));
  return sent.text.match(/\/confirm\/([\w-]+)/)![1]!;
}

function post(path: string, fields: Record<string, string>, opts: { cookie?: string | null; origin?: string | null } = {}) {
  return SELF.fetch(`${ORIGIN}${path}`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...(opts.origin !== null && { origin: opts.origin ?? ORIGIN }),
      ...(opts.cookie && { cookie: opts.cookie }),
    },
    body: new URLSearchParams(fields),
  });
}

/** What a page holds: the question's ticket, the dashboard button's, and the browser cookie set with it. */
async function read(res: Response) {
  const html = await res.text();
  const set = res.headers.getSetCookie().find((c) => c.startsWith(`${OPEN_DASHBOARD_COOKIE}=`)) ?? null;
  return {
    html,
    hf: /name="hf" value="([^"]+)"/.exec(html)?.[1] ?? null,
    dash: /name="ticket" value="([^"]+)"/.exec(html)?.[1] ?? null,
    cookie: set ? set.split(";")[0]! : null,
  };
}

/** Confirms a new address's first form, waiting for the message that waited to go out. */
async function confirmed(http: Http, email = unique(), lang?: string) {
  const token = await confirmLink(http, email);
  const res = await post(`/confirm/${token}`, { action: "confirm", ...(lang && { lang }) });
  expect(res.status).toBe(200);
  await waitFor(async () => http.emails().some((e) => e.to[0] === email && e.subject.startsWith("New submission")));
  return { email, ...(await read(res)) };
}

const answer = (hf: string, source: string, extra: Record<string, string> = {}, opts: { origin?: string | null } = {}) =>
  post("/confirm/heard-from", { hf, source, ...extra }, opts);
const addressRow = (email: string) => db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get();

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the confirmed page's question", () => {
  it("asks under the dashboard button, as one-tap buttons that work without JavaScript", async () => {
    const http = mockFetch();
    const { html, hf, dash } = await confirmed(http);
    expect(hf).toMatch(/^[0-9a-z]{52}$/);
    expect(dash).toMatch(/^[0-9a-z]{52}$/);
    // The dashboard button stays the main action: first, and the only red button.
    expect(html.indexOf('action="/confirm/sign-in"')).toBeLessThan(html.indexOf('action="/confirm/heard-from"'));
    expect(html.match(/class="btn btn-primary"/g)).toHaveLength(1);
    expect(html).toContain("How did you hear about sendm8?");
    for (const value of HEARD_FROM_CHOICES) expect(html).toContain(`name="source" value="${value}"`);
    expect(html).toContain("An AI tool (ChatGPT, Claude, Lovable…)");
    expect(html).not.toContain("ai_assistant");
    expect(html).not.toContain("<script");
    // The question carries the dashboard ticket, so the next page can offer the button again.
    expect(html).toContain(`name="dash" value="${dash}"`);
  });

  it("saves one tap, then takes a name on the next page, and the dashboard button still works there", async () => {
    const http = mockFetch();
    const { email, hf, dash, cookie } = await confirmed(http);
    const res = await answer(hf!, "ai_tool", { dash: dash! });
    expect(res.status).toBe(200);
    const after = await read(res);
    expect(after.html).toContain("Thanks, that helps.");
    for (const name of HEARD_FROM_AI_NAMES) expect(after.html).toContain(`name="detail" value="${name}"`);
    expect(after.html).toContain('maxlength="200"');
    // The box is a form of its own: Enter in it saves what was typed, never the first name, and a tapped
    // name isn't sent with the empty box.
    const box = after.html.indexOf('id="hf-detail"');
    const boxForm = after.html.slice(after.html.lastIndexOf("<form", box), after.html.indexOf("</form>", box));
    expect(boxForm.match(/type="submit"/g)).toHaveLength(1);
    expect(boxForm).not.toContain('value="ChatGPT"');
    expect(after.hf).toMatch(/^[0-9a-z]{52}$/);
    expect(after.hf).not.toBe(hf);
    expect(after.dash).toBe(dash);
    expect(await addressRow(email)).toMatchObject({ heardFrom: "ai_tool", heardFromDetail: null });
    await waitFor(async () => http.to("alerts.example.com").find((r) => JSON.stringify(r.body).includes("(no account) found sendm8 via an ai tool")));

    const named = await post("/confirm/heard-from", { hf: after.hf!, detail: "Muse", dash: dash! });
    expect(named.status).toBe(200);
    const saved = await read(named);
    expect(saved.html).toContain("Saved: <strong>Muse</strong>");
    expect(saved.dash).toBe(dash);
    expect(saved.hf).toBeNull();
    expect(await addressRow(email)).toMatchObject({ heardFrom: "ai_tool", heardFromDetail: "Muse" });

    // The detail ticket works once.
    expect((await post("/confirm/heard-from", { hf: after.hf!, detail: "Grok" })).status).toBe(400);
    expect((await addressRow(email))?.heardFromDetail).toBe("Muse");

    // Signing in from here makes the account, which takes the answer and isn't asked again.
    const signedIn = await post("/confirm/sign-in", { ticket: dash! }, { cookie });
    expect(signedIn.status).toBe(303);
    const session = sessionCookieFrom(signedIn)!;
    const me = await api<{ data: MeDto }>("/me", { headers: { cookie: session, origin: ORIGIN } });
    expect(me.body.data.heardFrom).toBe("ai_tool");
    const account = await db().select().from(user).where(eq(user.email, email)).get();
    expect(await db().select().from(userSettings).where(eq(userSettings.userId, account!.id)).get()).toMatchObject({ heardFrom: "ai_tool", heardFromDetail: "Muse" });
  });

  it("takes a few words for answers other than AI, capped at 200", async () => {
    const http = mockFetch();
    const { email, hf } = await confirmed(http);
    const after = await read(await answer(hf!, "friend"));
    expect(after.html).toContain("Who should we thank?");
    expect(after.html).not.toContain('name="detail" value="Claude"');
    // No dashboard ticket came in, so the page offers sign-in instead.
    expect(after.dash).toBeNull();
    expect(after.html).toContain("/app/sign-in");
    await post("/confirm/heard-from", { hf: after.hf!, detail: `  ${"x".repeat(250)}  ` });
    expect((await addressRow(email))?.heardFromDetail).toBe("x".repeat(200));
  });

  it("works once, only from this site's page, and only for a real choice", async () => {
    const http = mockFetch();
    const { email, hf } = await confirmed(http);
    // Another site's form, or no Origin: refused, and nothing is written.
    expect((await answer(hf!, "github", {}, { origin: "https://evil.example" })).status).toBe(400);
    expect((await answer(hf!, "github", {}, { origin: null })).status).toBe(400);
    expect((await addressRow(email))?.heardFrom).toBeNull();

    expect((await answer(hf!, "tiktok")).status).toBe(400);
    expect((await addressRow(email))?.heardFrom).toBeNull();
    // The ticket went with that try, whatever was posted.
    const again = await answer(hf!, "github");
    expect(again.status).toBe(400);
    expect(await again.text()).toContain("This question has closed.");
    expect((await addressRow(email))?.heardFrom).toBeNull();
    // Made-up tickets do nothing either.
    expect((await answer("a".repeat(52), "github")).status).toBe(400);
    expect((await answer("", "github")).status).toBe(400);
  });

  it("refuses a ticket that has run out", async () => {
    const http = mockFetch();
    const { email } = await confirmed(http);
    const row = await addressRow(email);
    const old = await issueHeardFromTicket(env, { step: "answer", addressId: row!.id, email }, 30, Date.now() - 31 * 60_000);
    expect((await answer(old, "search")).status).toBe(400);
    expect((await addressRow(email))?.heardFrom).toBeNull();
  });

  it("never writes over an answer, nor asks the address again", async () => {
    const http = mockFetch();
    const { email, hf } = await confirmed(http);
    await answer(hf!, "search");
    // A second ticket for the same address (another confirmation's page) can't switch it.
    const row = await addressRow(email);
    const second = await issueHeardFromTicket(env, { step: "answer", addressId: row!.id, email }, 30);
    const res = await answer(second, "github");
    expect(res.status).toBe(200);
    const page = await read(res);
    expect(page.html).toContain("Thanks, that helps.");
    expect(page.hf).toBeNull();
    expect((await addressRow(email))?.heardFrom).toBe("search");

    // That address isn't asked again; another address (a +tag of it) is a page of its own and is.
    expect(await shouldAskHeardFrom(env, { id: row!.id, email })).toBe(false);
    const token = await confirmLink(http, email.replace("@", "+two@"));
    const next = await read(await post(`/confirm/${token}`, { action: "confirm" }));
    expect(next.hf).not.toBeNull();
    expect((await addressRow(email))?.heardFrom).toBe("search");
  });

  it("isn't asked when the account this address signs in with has answered or skipped", async () => {
    const http = mockFetch();
    for (const heardFrom of ["github", "skipped"]) {
      const email = unique();
      const account = await createUser({ email });
      await db().insert(userSettings).values({ userId: account.id, heardFrom, heardFromAt: Date.now() });
      const { html, hf } = await confirmed(http, email);
      expect(hf).toBeNull();
      expect(html).not.toContain("How did you hear about sendm8?");
    }
  });

  it("is in the page's language, right to left in Arabic", async () => {
    const http = mockFetch();
    const de = await confirmed(http, unique(), "de");
    expect(de.html).toContain("Wie haben Sie von sendm8 erfahren?");
    expect(de.html).toContain("Ein KI-Tool (ChatGPT, Claude, Lovable…)");
    const after = await read(await post("/confirm/heard-from", { hf: de.hf!, source: "ai_tool", lang: "de" }));
    expect(after.html).toContain("Danke, das hilft uns.");
    const ar = await confirmed(http, unique(), "ar");
    expect(ar.html).toContain('dir="rtl"');
    expect(ar.html).toContain("كيف سمعت عن sendm8؟");
    const arAfter = await read(await post("/confirm/heard-from", { hf: ar.hf!, source: "ai_tool", lang: "ar" }));
    // Product names are buttons that stay left to right inside the Arabic page.
    expect(arAfter.html).toContain('value="ChatGPT" dir="ltr"');
  });
});

describe("claiming an address that answered on the confirmed page", () => {
  it("gives the answer to an account that hasn't answered, or only skipped, and keeps the account's own", async () => {
    const http = mockFetch();
    const cases = [
      { own: null, expected: "friend" },
      { own: "skipped", expected: "friend" },
      { own: "github", expected: "github" },
    ];
    for (const { own, expected } of cases) {
      const { email, hf } = await confirmed(http);
      await answer(hf!, "friend");
      const account = await createUser({ email, emailVerified: true });
      if (own) await db().insert(userSettings).values({ userId: account.id, heardFrom: own, heardFromAt: Date.now() - 1000 });
      const { headers } = await signIn(account.id);
      const me = await api<{ data: MeDto }>("/me", { headers });
      expect(me.body.data.heardFrom).toBe(expected);
    }
  });

  it("puts a name given after the account took the answer on both", async () => {
    const http = mockFetch();
    const { email, hf } = await confirmed(http);
    const after = await read(await answer(hf!, "ai_tool"));
    const account = await createUser({ email, emailVerified: true });
    const { headers } = await signIn(account.id);
    expect((await api<{ data: MeDto }>("/me", { headers })).body.data.heardFrom).toBe("ai_tool");
    await post("/confirm/heard-from", { hf: after.hf!, detail: "Freebuff" });
    expect((await db().select().from(userSettings).where(eq(userSettings.userId, account.id)).get())?.heardFromDetail).toBe("Freebuff");
    expect((await addressRow(email))?.heardFromDetail).toBe("Freebuff");
  });

  it("gives the answer to an account that took the answer before it was written (another tab)", async () => {
    const http = mockFetch();
    const { email, hf } = await confirmed(http);
    const account = await createUser({ email, emailVerified: true });
    const { headers } = await signIn(account.id);
    expect((await api<{ data: MeDto }>("/me", { headers })).body.data.heardFrom).toBeNull();
    expect((await answer(hf!, "article")).status).toBe(200);
    expect((await api<{ data: MeDto }>("/me", { headers })).body.data.heardFrom).toBe("article");
  });
});
