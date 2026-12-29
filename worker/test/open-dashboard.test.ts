import { createExecutionContext, SELF, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forms, usageDaily, user } from "../src/db/schema";
import worker from "../src/index";
import { claimAtSignIn } from "../src/pipeline/claim-at-sign-in";
import { issueTicket, OPEN_DASHBOARD_COOKIE } from "../src/pipeline/open-dashboard";
import { claimFormsForAddresses } from "../src/pipeline/zero-signup";
import { addAddress, api, createUser, db, mockFetch, postJson, randomIp, sessionCookieFrom, signIn, waitFor } from "./helpers";

/**
 * The "Open your dashboard" button on the page after confirming a no-account form (pipeline/open-dashboard.ts).
 */

type Http = ReturnType<typeof mockFetch>;

let counter = 0;
const unique = (domain = "open-dash.dev") => `owner${Date.now()}${counter++}@${domain}`;
const ORIGIN = "https://sendm8.test";

/** A first submission to `email`'s endpoint (or a sign-up, for a list), and the confirm link it emails. */
async function waitingFor(http: Http, email: string, kind: "form" | "list" = "form") {
  const res =
    kind === "form"
      ? await postJson(email, { message: "Hello" })
      : await SELF.fetch(`${ORIGIN}/l/${email}`, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp() },
          body: JSON.stringify({ email: unique("people.dev") }),
        });
  expect(res.status).toBeLessThan(300);
  const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email && /\/confirm\//.test(e.text)));
  return sent.text.match(/\/confirm\/([\w-]+)/)![1]!;
}

/** As the confirm page's buttons post: from this site, so with its Origin (or another, or none, to test that). */
function confirm(token: string, opts: { action?: "confirm" | "decline"; cookie?: string; lang?: string; origin?: string | null } = {}) {
  return SELF.fetch(`${ORIGIN}/confirm/${token}`, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...(opts.origin !== null && { origin: opts.origin ?? ORIGIN }),
      ...(opts.cookie && { cookie: opts.cookie }),
    },
    body: new URLSearchParams({ action: opts.action ?? "confirm", ...(opts.lang && { lang: opts.lang }) }),
  });
}

/** The ticket in a confirmed page's button, and the browser cookie the page set with it. */
async function offerFrom(res: Response) {
  const html = await res.text();
  const ticket = /name="ticket" value="([^"]+)"/.exec(html)?.[1] ?? null;
  const set = res.headers.getSetCookie().find((c) => c.startsWith(`${OPEN_DASHBOARD_COOKIE}=`)) ?? null;
  return { html, ticket, set, cookie: set ? set.split(";")[0]! : null };
}

function press(ticket: string, opts: { cookie?: string | null; origin?: string | null; lang?: string } = {}) {
  return SELF.fetch(`${ORIGIN}/confirm/sign-in`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...(opts.origin !== null && { origin: opts.origin ?? ORIGIN }),
      ...(opts.cookie && { cookie: opts.cookie }),
    },
    body: new URLSearchParams({ ticket, ...(opts.lang && { lang: opts.lang }) }),
  });
}

/** Confirming hands the waiting message to waitUntil: wait for it, so it's sent while fetch is still faked. */
const backlogDelivered = (http: Http, email: string) => waitFor(async () => http.emails().some((e) => e.to[0] === email && e.subject.startsWith("New message")));

/** Confirms a new address's first form, and the button the page offers. */
async function confirmedOffer(http: Http, email = unique()) {
  const token = await waitingFor(http, email);
  const res = await confirm(token);
  expect(res.status).toBe(200);
  await backlogDelivered(http, email);
  return { email, token, ...(await offerFrom(res)) };
}

const usersWithEmail = (email: string) => db().select().from(user).where(eq(user.email, email)).all();
const signUpAlerted = (http: Http) => waitFor(async () => http.to("alerts.example.com").length > 0);

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the confirmed page's dashboard button", () => {
  it("signs a new address in once, with the session an OAuth sign-in gets, and its form moves in", async () => {
    const http = mockFetch();
    const { email, ticket, set, cookie, html } = await confirmedOffer(http);
    expect(html).toContain("Open your dashboard");
    expect(html).toContain(`arrive at <strong>${email}</strong>`);
    expect(html).toContain("Free, and no password needed.");
    expect(ticket).toMatch(/^[0-9a-z]{52}$/);
    // Tied to this browser, sent only to the button's own path, and never to another site's request.
    expect(set).toMatch(/HttpOnly/);
    expect(set).toMatch(/SameSite=Strict/);
    expect(set).toMatch(/Path=\/confirm\/sign-in/);
    expect(set).toMatch(/Max-Age=600/);
    expect(set).toMatch(/Secure/);
    // Nothing signs anyone in until the button is pressed.
    expect(await usersWithEmail(email)).toHaveLength(0);

    const res = await press(ticket!, { cookie });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/app`);
    const session = sessionCookieFrom(res)!;
    expect(session).toBeTruthy();
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((c) => /^sendm8_signed_in=1/.test(c))).toBe(true);
    expect(cookies.some((c) => c.startsWith(`${OPEN_DASHBOARD_COOKIE}=;`) && /Max-Age=0/.test(c))).toBe(true);

    await signUpAlerted(http);
    const users = await usersWithEmail(email);
    expect(users).toHaveLength(1);
    expect(users[0]!.emailVerified).toBe(true);
    // The form is in the account already, whether or not the dashboard ever loads.
    const form = await db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
    expect(form!.userId).toBe(users[0]!.id);
    const me = await api<{ data: { user: { email: string } } }>("/me", { headers: { cookie: session, origin: ORIGIN } });
    expect(me.body.data.user.email).toBe(email);

    // Once only.
    const again = await press(ticket!, { cookie });
    expect(again.status).toBe(400);
    expect(await again.text()).toContain("That button has expired.");
    expect(sessionCookieFrom(again)).toBeNull();
  });

  it("brings in the inbox's other waiting forms as it signs in, and delivers their messages", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    const tagged = email.replace("@", "+shop@");
    // A different text, so it isn't held as a repeat (src/pipeline/same-text.ts).
    expect((await postJson(tagged, { message: "Is the blue one still for sale?" })).status).toBeLessThan(300);
    await waitFor(async () => http.emails().some((e) => e.to[0] === tagged && /\/confirm\//.test(e.text)));

    const res = await press(ticket!, { cookie });
    expect(res.status).toBe(303);
    const [made] = await usersWithEmail(email);
    const form = await db().select().from(forms).where(eq(forms.ownerEmail, tagged)).get();
    expect(form).toMatchObject({ userId: made!.id, status: "active" });
    await backlogDelivered(http, tagged);
  });

  it("still signs in when the forms can't be moved", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch();
    const someone = await createUser({ email: unique(), emailVerified: true });
    const broken = { ...env, DB: { prepare: () => { throw new Error("D1 is overloaded"); } } } as unknown as Env;
    const ctx = createExecutionContext();
    await expect(claimAtSignIn(broken, ctx, someone)).resolves.toBeUndefined();
    await waitOnExecutionContext(ctx);
    expect(log).toHaveBeenCalledWith("claiming forms at sign-in", expect.any(Error));
  });

  it("is offered for a list too, with what the dashboard does for lists", async () => {
    const http = mockFetch();
    const email = unique();
    const token = await waitingFor(http, email, "list");
    const { html, ticket } = await offerFrom(await confirm(token));
    expect(html).toContain("See who signed up, remove anyone who asks");
    expect(ticket).toBeTruthy();
  });

  it("is offered in the page's language", async () => {
    const http = mockFetch();
    const email = unique();
    const token = await waitingFor(http, email);
    const { html } = await offerFrom(await confirm(token, { lang: "de" }));
    expect(html).toContain("Dashboard öffnen");
    await backlogDelivered(http, email);
  });

  it("isn't offered again from the spent confirm link, nor after Not me", async () => {
    const http = mockFetch();
    const { token } = await confirmedOffer(http);
    for (const res of [await confirm(token), await SELF.fetch(`${ORIGIN}/confirm/${token}`)]) {
      const { html, ticket, set } = await offerFrom(res);
      expect(html).toContain("That link&#39;s gone stale.");
      expect(ticket).toBeNull();
      expect(set).toBeNull();
    }

    const declinedToken = await waitingFor(http, unique());
    const declined = await offerFrom(await confirm(declinedToken, { action: "decline" }));
    expect(declined.html).toContain("It&#39;s stopped.");
    expect(declined.ticket).toBeNull();
    expect(declined.set).toBeNull();
  });

  it("works only in the browser that confirmed: without its cookie the ticket is spent and nothing signs in", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    expect((await press(ticket!, { cookie: null })).status).toBe(400);
    expect((await press(ticket!, { cookie: `${OPEN_DASHBOARD_COOKIE}=${"x".repeat(52)}` })).status).toBe(400);
    expect((await press(ticket!, { cookie })).status).toBe(400);
    expect(await usersWithEmail(email)).toHaveLength(0);
  });

  it("refuses a press from another site, which can't send the cookie anyway", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    for (const origin of ["https://evil.example", null]) {
      const res = await press(ticket!, { cookie, origin });
      expect(res.status).toBe(400);
      expect(sessionCookieFrom(res)).toBeNull();
    }
    expect(await usersWithEmail(email)).toHaveLength(0);
  });

  it("isn't offered when another site posted the confirmation, which still goes through", async () => {
    // From the security review: another site auto-submitting the attacker's own confirm link in a victim's
    // browser used to leave that browser with a ticket and cookie for the attacker's account (login CSRF).
    const http = mockFetch();
    for (const origin of ["https://evil.example", null]) {
      const email = unique("attacker-co.dev");
      const token = await waitingFor(http, email);
      const res = await confirm(token, { origin });
      expect(res.status).toBe(200);
      const { html, ticket, set } = await offerFrom(res);
      expect(html).toContain("Mail&#39;s on its way");
      expect(html).toContain("Sign in to see your messages");
      expect(ticket).toBeNull();
      expect(set).toBeNull();
      await backlogDelivered(http, email);
      expect((await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!.status).toBe("active");
    }
  });

  it("refuses a made-up ticket, and one that has expired", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    expect((await press("a".repeat(52), { cookie })).status).toBe(400);
    await env.DB.prepare("UPDATE verification SET expires_at = ?1 WHERE identifier LIKE 'open-dashboard:%' AND value LIKE ?2")
      .bind(Date.now() - 1000, `%"${email}"%`)
      .run();
    const res = await press(ticket!, { cookie });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Sign in instead");
    expect(await usersWithEmail(email)).toHaveLength(0);
  });

  it("stores only a hash of the ticket and of the browser's value", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    const row = await env.DB.prepare("SELECT identifier, value FROM verification WHERE value LIKE ?1").bind(`%"${email}"%`).first<{ identifier: string; value: string }>();
    expect(row!.identifier).toMatch(/^open-dashboard:[0-9a-f]{64}$/);
    expect(row!.identifier).not.toContain(ticket!);
    expect(row!.value).not.toContain(cookie!.split("=")[1]!);
  });

  it("isn't offered for an address an account signs in with: a stranger's form must not open that account", async () => {
    // From the security review: anyone can post to /f/<someone's account address>, which emails them a
    // confirm link, and whoever holds that link (forwarded, in a ticketing system) used to get a session.
    const http = mockFetch();
    const email = unique("victim-co.dev");
    const victim = await createUser({ email, emailVerified: true });
    const token = await waitingFor(http, email);
    const { html, ticket, set } = await offerFrom(await confirm(token));
    await backlogDelivered(http, email);
    expect(html).toContain("Sign in to see your messages");
    expect(html).toContain(`href="${ORIGIN}/app/sign-in"`);
    expect(ticket).toBeNull();
    expect(set).toBeNull();

    // A ticket for it can't be made, but the button refuses one anyway.
    const made = await issueTicket(env, victim.email);
    const res = await press(made.ticket, { cookie: `${OPEN_DASHBOARD_COOKIE}=${made.browser}` });
    expect(res.status).toBe(400);
    expect(sessionCookieFrom(res)).toBeNull();
  });

  it("refuses when the address has become an account's since the page was shown", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    await createUser({ email, emailVerified: true });
    const res = await press(ticket!, { cookie });
    expect(res.status).toBe(400);
    expect(sessionCookieFrom(res)).toBeNull();
  });

  it("is offered for an address that's also an extra address on someone's account, and makes its own account", async () => {
    const http = mockFetch();
    const email = unique("gmail.com").replace("owner", "own.er");
    const token = await waitingFor(http, email);
    const someone = await createUser({ email: unique(), emailVerified: true });
    // The same Gmail inbox, verified on their account under another spelling.
    await addAddress(someone.id, email.replace("own.er", "owner"));
    const { html, ticket, set } = await offerFrom(await confirm(token));
    await backlogDelivered(http, email);
    // The form confirmed just now is outside that account, and doesn't move there by itself.
    expect(html).not.toContain("is part of a sendm8 account");
    expect(ticket).not.toBeNull();
    const res = await press(ticket!, { cookie: set!.split(";")[0]! });
    expect(sessionCookieFrom(res)).not.toBeNull();
    const [made] = await usersWithEmail(email);
    expect(made!.id).not.toBe(someone.id);
  });

  it("checks again when pressed: an address whose form moved to an account since the page was shown gets the note, not a session", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http, unique("gmail.com").replace("owner", "own.er"));
    const someone = await createUser({ email: unique(), emailVerified: true });
    await addAddress(someone.id, email.replace("own.er", "owner"));
    await claimFormsForAddresses(env, someone.id, [email]);
    const res = await press(ticket!, { cookie });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Sign in the way you usually do.");
    expect(sessionCookieFrom(res)).toBeNull();
    expect(await usersWithEmail(email)).toHaveLength(0);
  });

  it("never switches accounts: signed in as someone else, the page says how to bring the address in", async () => {
    const http = mockFetch();
    const email = unique();
    const token = await waitingFor(http, email);
    const other = await createUser({ email: unique(), emailVerified: true });
    const { headers } = await signIn(other.id);
    const { html, ticket, set } = await offerFrom(await confirm(token, { cookie: headers.cookie }));
    await backlogDelivered(http, email);
    expect(html).toContain(`signed in as <strong>${other.email}</strong>`);
    expect(html).toContain("Settings → Email addresses");
    expect(html).toContain(`href="${ORIGIN}/app"`);
    expect(ticket).toBeNull();
    expect(set).toBeNull();
  });

  it("goes straight to the dashboard for the account that already uses the address, when it's signed in", async () => {
    const http = mockFetch();
    const email = unique();
    const token = await waitingFor(http, email);
    const owner = await createUser({ email, emailVerified: true });
    const { headers } = await signIn(owner.id);
    const { html, ticket } = await offerFrom(await confirm(token, { cookie: headers.cookie }));
    await backlogDelivered(http, email);
    expect(html).not.toContain("signed in as");
    expect(html).toContain(`href="${ORIGIN}/app"`);
    expect(ticket).toBeNull();
  });

  it("doesn't switch accounts when pressed after signing in to another one", async () => {
    const http = mockFetch();
    const { email, ticket, cookie } = await confirmedOffer(http);
    const other = await createUser({ email: unique(), emailVerified: true });
    const { headers } = await signIn(other.id);
    const res = await press(ticket!, { cookie: `${cookie}; ${headers.cookie}` });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("You&#39;re signed in to another account.");
    expect(sessionCookieFrom(res)).toBeNull();
    expect(await usersWithEmail(email)).toHaveLength(0);
  });

  it("is off, with sign-in codes, at 0 codes per inbox", async () => {
    const http = mockFetch();
    const email = unique();
    const token = await waitingFor(http, email);
    const ctx = createExecutionContext();
    const res = await worker.fetch(
      new Request(`${ORIGIN}/confirm/${token}`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", origin: ORIGIN },
        body: new URLSearchParams({ action: "confirm" }),
      }),
      { ...env, LIMITS_JSON: JSON.stringify({ signInCodesPerInboxPerDay: 0 }) } as Env,
      ctx,
    );
    await waitOnExecutionContext(ctx);
    await backlogDelivered(http, email);
    const { html, ticket, set } = await offerFrom(res);
    expect(html).toContain("Sign in to see your messages");
    expect(ticket).toBeNull();
    expect(set).toBeNull();
  });
});
