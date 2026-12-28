import { createExecutionContext, SELF, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLOSED_PLUGIN_PATHS, getAuth } from "../src/auth";
import { getLimits } from "../src/config";
import { emailAddresses, forms, usageDaily, user, userSettings } from "../src/db/schema";
import { isSuppressed, suppress } from "../src/email/suppression";
import { hashIp } from "../src/lib/crypto";
import { inboxKey, ownedInbox } from "../src/lib/email-address";
import { ipNetwork } from "../src/lib/http";
import { newFormId, newId } from "../src/lib/ids";
import { dayKey } from "../src/lib/time";
import worker from "../src/index";
import { codeAccount } from "../src/pipeline/code-account";
import { codeIdentifier, sendSignInCode } from "../src/pipeline/sign-in-code";
import { addAddress, api, burstStatuses, createUser, db, mockFetch, randomIp, sessionCookieFrom, waitFor } from "./helpers";

type Http = ReturnType<typeof mockFetch>;

let counter = 0;
const unique = (domain = "code-owner.dev") => `owner${Date.now()}${counter++}@${domain}`;

/** A no-account form its owner confirmed: the form, and its verified address outside any account. */
async function knownAddress(email: string, opts: { locale?: string; verified?: boolean } = {}) {
  const form = {
    id: newFormId(),
    userId: null,
    name: `Form for ${email}`,
    status: "active" as const,
    ownerEmail: email,
    ownerInbox: inboxKey(email),
    settings: { aiSpamScoring: false, ...(opts.locale && { locale: opts.locale }) },
    createdAt: Date.now(),
  };
  await db().insert(forms).values(form as typeof forms.$inferInsert);
  await db()
    .insert(emailAddresses)
    .values({ id: newId(), userId: null, email, verifiedAt: opts.verified === false ? null : Date.now(), createdAt: Date.now() });
  return form;
}

function askForCode(email: string, opts: { ip?: string; lang?: string; origin?: string | null } = {}) {
  return SELF.fetch("https://sendm8.test/api/sign-in-code/send", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "cf-connecting-ip": opts.ip ?? randomIp(),
      ...(opts.origin !== null && { origin: opts.origin ?? "https://sendm8.test" }),
    },
    body: JSON.stringify({ email, ...(opts.lang && { lang: opts.lang }) }),
  });
}

function useCode(email: string, code: string, opts: { ip?: string; cookie?: string } = {}) {
  return SELF.fetch("https://sendm8.test/api/sign-in-code/verify", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://sendm8.test", "cf-connecting-ip": opts.ip ?? randomIp(), ...(opts.cookie && { cookie: opts.cookie }) },
    body: JSON.stringify({ email, code }),
  });
}

const emailsTo = (http: Http, to: string) => http.emails().filter((e) => e.to[0] === to);
const codeOf = (email: { subject: string }) => /^(\d{6})\D/.exec(email.subject)?.[1] ?? null;

/** The code emailed to `to`: waits for the request's background work to send it. */
async function codeSentTo(http: Http, to: string, nth = 1) {
  const email = await waitFor(async () => emailsTo(http, to).filter((e) => codeOf(e))[nth - 1]);
  return codeOf(email)!;
}

/** How many code rows (real or decoy) are stored for an address. */
const storedFor = async (email: string) =>
  (await env.DB.prepare("SELECT count(*) AS n FROM verification WHERE identifier = ?1").bind(codeIdentifier(email)).first<{ n: number }>())!.n;

/** Waits until a request's background work has stored its code or decoy (the n-th for this address). */
const settled = (email: string) => waitFor(async () => (await storedFor(email)) >= 1);

/** Asks for a code and waits until that request's background work is done (its note is the newest). */
async function askAndSettle(email: string, opts: { lang?: string } = {}) {
  const since = Date.now();
  await askForCode(email, opts);
  const lower = email.toLowerCase();
  const key = `sign-in-ask-${ownedInbox(lower) ?? lower}`;
  await waitFor(async () => {
    const note = await env.DB.prepare("SELECT created_at AS at FROM verification WHERE identifier = ?1").bind(key).first<{ at: number }>();
    return note && note.at >= since;
  });
}

const usersWithEmail = (email: string) => db().select().from(user).where(eq(user.email, email)).all();

/** A new user sets off the operator's sign-up alert in the background: wait for it, so it's sent while fetch is still faked. */
const signUpAlerted = (http: Http) => waitFor(async () => http.to("alerts.example.com").length > 0);

async function errorOf(res: Response) {
  return { status: res.status, code: (await res.json<{ error: { code: string } }>()).error.code };
}

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
  await db().delete(usageDaily).where(eq(usageDaily.scope, "sign_in_code_all"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("asking for a sign-in code", () => {
  it("emails a code to a confirmed no-account address, and the code makes one verified user whose form moves in", async () => {
    const http = mockFetch();
    const owner = unique();
    const form = await knownAddress(owner);

    const res = await askForCode(owner);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { sent: true } });

    const code = await codeSentTo(http, owner);
    const sent = emailsTo(http, owner)[0]!;
    expect(sent.subject).toBe(`${code} is your sendm8 sign-in code`);
    expect(sent.text).toContain(`Sign-in code: ${code}`);
    expect(sent.text).toContain("10 minutes");
    expect(sent.text).toContain("ignore this email");
    // Nothing in it signs anyone in: no links at all.
    expect(sent.html).not.toMatch(/<a\s/);
    expect(sent.text).not.toMatch(/https?:\/\//);

    const signedIn = await useCode(owner.toUpperCase(), code);
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toEqual({ data: { signedIn: true } });
    const cookie = sessionCookieFrom(signedIn)!;
    expect(cookie).toBeTruthy();

    await signUpAlerted(http);
    const users = await usersWithEmail(owner);
    expect(users).toHaveLength(1);
    expect(users[0]!.emailVerified).toBe(true);

    // The form is in the account already, whether or not the dashboard ever loads.
    const claimed = await db().select().from(forms).where(eq(forms.id, form.id)).get();
    expect(claimed!.userId).toBe(users[0]!.id);
    const me = await api<{ data: { user: { email: string } } }>("/me", { headers: { cookie, origin: "https://sendm8.test" } });
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(owner);
  });

  it("sets the session cookies an OAuth sign-in sets, and the signed-in marker, and signing out clears them", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner);
    await askForCode(owner);
    const res = await useCode(owner, await codeSentTo(http, owner));
    await signUpAlerted(http);
    const cookies = res.headers.getSetCookie();
    expect(cookies.find((c) => c.startsWith("__Secure-sendm8.session_token="))).toMatch(/Max-Age=604800; Path=\/; HttpOnly; Secure; SameSite=Lax$/);
    expect(cookies.find((c) => c.startsWith("__Secure-sendm8.session_data="))).toMatch(/HttpOnly; Secure; SameSite=Lax$/);
    expect(cookies.find((c) => c.startsWith("sendm8_signed_in="))).toBe("sendm8_signed_in=1; Path=/; SameSite=Lax; Max-Age=604800; Secure");

    const out = await SELF.fetch("https://sendm8.test/api/auth/sign-out", {
      method: "POST",
      headers: { cookie: sessionCookieFrom(res)!, origin: "https://sendm8.test", "content-type": "application/json" },
      body: "{}",
    });
    expect(out.status).toBe(200);
    expect(out.headers.getSetCookie().find((c) => c.startsWith("sendm8_signed_in="))).toContain("Max-Age=0");
  });

  it("signs an existing user into their own account, and changes nothing else about it", async () => {
    const http = mockFetch();
    const owner = await createUser({ email: unique("acme-co.dev"), emailVerified: true, name: "Kim" });
    await env.DB.prepare("INSERT INTO account (id, account_id, provider_id, user_id, created_at, updated_at) VALUES (?1, ?2, 'google', ?3, ?4, ?4)")
      .bind(newId(), `g-${counter++}`, owner.id, Date.now())
      .run();

    await askForCode(owner.email);
    const res = await useCode(owner.email, await codeSentTo(http, owner.email));
    expect(res.status).toBe(200);

    const session = await getAuth(env).api.getSession({ headers: new Headers({ cookie: sessionCookieFrom(res)! }) });
    expect(session!.user.id).toBe(owner.id);
    expect(await usersWithEmail(owner.email)).toHaveLength(1);
    const after = (await usersWithEmail(owner.email))[0]!;
    expect({ name: after.name, emailVerified: after.emailVerified }).toEqual({ name: "Kim", emailVerified: true });
    // Their Google sign-in is still there; the code added no account row.
    const accounts = await env.DB.prepare("SELECT provider_id AS provider FROM account WHERE user_id = ?1").bind(owner.id).all<{ provider: string }>();
    expect(accounts.results).toEqual([{ provider: "google" }]);
  });

  it("finds an account under another spelling of the same Gmail inbox, and sends the code to the account's address", async () => {
    const http = mockFetch();
    const name = `kimsmith${counter++}`;
    const owner = await createUser({ email: `${name}@gmail.com`, emailVerified: true });
    const typed = `Kim.${name.slice(3)}+forms@googlemail.com`;

    await askForCode(typed);
    const code = await codeSentTo(http, owner.email);
    expect(emailsTo(http, typed.toLowerCase())).toHaveLength(0);
    const res = await useCode(typed, code);
    expect(res.status).toBe(200);
    const session = await getAuth(env).api.getSession({ headers: new Headers({ cookie: sessionCookieFrom(res)! }) });
    expect(session!.user.id).toBe(owner.id);
    expect(await usersWithEmail(typed.toLowerCase())).toHaveLength(0);
  });

  it("finds an account with a dotted Gmail address through the forms it holds for that inbox", async () => {
    const name = `kim.smith${counter++}`;
    const owner = await createUser({ email: `${name}@gmail.com`, emailVerified: true });
    await db().insert(forms).values({ id: newFormId(), userId: owner.id, name: "Contact", ownerEmail: owner.email, ownerInbox: inboxKey(owner.email), createdAt: Date.now() });
    expect(await codeAccount(env, `${name.replace(".", "")}@gmail.com`)).toMatchObject({ kind: "user", userId: owner.id, email: owner.email });
  });

  it("finds an account whose own email is any dotted spelling of the Gmail inbox, with no forms to go by", async () => {
    for (const dots of ["k.imsmith", "k.i.m.s.mith", "kims.mith", "kimsmit.h"]) {
      const tail = `${Date.now()}${counter++}`;
      const owner = await createUser({ email: `${dots}${tail}@gmail.com`, emailVerified: true });
      expect(await codeAccount(env, `kimsmith${tail}+x@googlemail.com`), dots).toMatchObject({ kind: "user", userId: owner.id, email: owner.email });
    }
    // A short name too.
    const short = await createUser({ email: `a.b${counter++}@gmail.com`, emailVerified: false });
    expect(await codeAccount(env, short.email.replace(".", ""))).toMatchObject({ kind: "none", email: short.email });
  });

  it("calls a Gmail inbox attached when an account has it under a spelling no form uses, unless it has forms of its own", async () => {
    // From the security review: an account's dotted extra address was missed.
    const http = mockFetch();
    const base = `kimsmith${Date.now()}${counter++}`;
    const other = await createUser({ email: unique("corp-x.dev"), emailVerified: true });
    await addAddress(other.id, `${base.slice(0, 1)}.${base.slice(1)}@gmail.com`, true);
    expect(await codeAccount(env, `${base}@gmail.com`)).toEqual({ kind: "attached", email: `${base}@gmail.com` });
    expect(await sendSignInCode(env, `${base}@gmail.com`, null)).toBe("attached");
    expect(emailsTo(http, `${base}@gmail.com`)[0]!.subject).toBe("Signing in to sendm8");
    expect(await usersWithEmail(`${base}@gmail.com`)).toHaveLength(0);
    // A form confirmed outside that account doesn't move there by itself, so its owner can sign in to it.
    await knownAddress(`${base}+shop@gmail.com`);
    expect(await codeAccount(env, `${base}@gmail.com`)).toEqual({ kind: "new", email: `${base}+shop@gmail.com` });
  });

  it("doesn't let a non-Gmail +tag stand for the base address's account", async () => {
    const owner = await createUser({ email: unique("tags-co.dev"), emailVerified: true });
    const tagged = owner.email.replace("@", "+x@");
    expect((await codeAccount(env, tagged)).kind).toBe("none");
    expect(await codeAccount(env, owner.email)).toMatchObject({ kind: "user", userId: owner.id });
  });

  it("sends an address that's an extra address on someone's account a note, not a code, and makes no user", async () => {
    const http = mockFetch();
    const employee = await createUser({ email: unique("personal.dev"), emailVerified: true });
    const shared = unique("shared-mailbox.dev");
    await addAddress(employee.id, shared, true);

    const res = await askForCode(shared);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { sent: true } });
    const note = await waitFor(async () => emailsTo(http, shared)[0]);
    expect(note.subject).toBe("Signing in to sendm8");
    expect(note.text).toContain("attached to a sendm8 account");
    expect(note.text).toContain("Sign in to that account the way you usually do");
    expect(note.text).toContain("https://sendm8.test/app/sign-in");
    expect(codeOf(note)).toBeNull();
    expect(note.text).not.toMatch(/\b\d{6}\b/);

    // Whatever is tried, nobody signs in: not into a new account, not into the employee's.
    await settled(shared);
    for (let i = 0; i < 3; i++) expect(await errorOf(await useCode(shared, String(100000 + i)))).toEqual({ status: 400, code: "invalid_code" });
    expect(await errorOf(await useCode(shared, "999999"))).toEqual({ status: 400, code: "too_many_attempts" });
    expect(await usersWithEmail(shared)).toHaveLength(0);
  });

  it("sends nothing to an address it doesn't know, and makes no user", async () => {
    const http = mockFetch();
    const stranger = unique("stranger.dev");
    const res = await askForCode(stranger);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { sent: true } });
    await settled(stranger);
    expect(emailsTo(http, stranger)).toHaveLength(0);
    expect(await errorOf(await useCode(stranger, "123456"))).toEqual({ status: 400, code: "invalid_code" });
    expect(await usersWithEmail(stranger)).toHaveLength(0);
  });

  it("sends nothing for an address that was never confirmed", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner, { verified: false });
    await askForCode(owner);
    await settled(owner);
    expect(emailsTo(http, owner)).toHaveLength(0);
  });

  it("sends nothing to a suppressed address, nor to a throwaway or reserved one confirmed before those were refused", async () => {
    const http = mockFetch();
    const bounced = unique();
    await knownAddress(bounced);
    await suppress(db(), bounced, "bounce", null);
    const throwaway = `old${counter++}@yopmail.com`;
    await knownAddress(throwaway);
    const reserved = `old${counter++}@example.com`;
    await knownAddress(reserved);

    for (const address of [bounced, throwaway, reserved]) {
      expect((await askForCode(address)).status).toBe(200);
      await settled(address);
      expect(emailsTo(http, address), address).toHaveLength(0);
    }
  });

  it("sends nothing to a Gmail inbox suppressed under its plain spelling, asked for at another (codes and notes)", async () => {
    const http = mockFetch();
    const name = `bounced${Date.now()}${counter++}`;
    const plain = `${name}@gmail.com`;
    const dotted = `${name.slice(0, 3)}.${name.slice(3)}@gmail.com`;
    await knownAddress(dotted);
    await suppress(db(), plain, "complaint", null);
    await askAndSettle(dotted);
    expect(emailsTo(http, dotted)).toHaveLength(0);

    // The note to an address on someone's account, likewise; and an inbox suppressed at the typed spelling.
    const attached = `${name}x@gmail.com`;
    await addAddress((await createUser({ email: unique("someone.dev"), emailVerified: true })).id, attached, true);
    await suppress(db(), attached, "bounce", null);
    await askAndSettle(`${name.slice(0, 2)}.${name.slice(2)}x@gmail.com`);
    expect(emailsTo(http, attached)).toHaveLength(0);
    expect(http.emails().filter((e) => e.to[0]!.includes(name))).toHaveLength(0);

    // A confirmation to the dotted spelling still goes by its exact address, as before.
    expect(await isSuppressed(env.DB, dotted)).toBe(false);
  });

  it("writes in the language stored for the address", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner, { locale: "de" });
    await askForCode(owner, { lang: "fr" });
    await codeSentTo(http, owner);
    expect(emailsTo(http, owner)[0]!.html).toContain('lang="de"');
  });

  it("writes to an account in its dashboard language, and otherwise in the page's", async () => {
    const http = mockFetch();
    const owner = await createUser({ email: unique("lang-co.dev"), emailVerified: true });
    await db().insert(userSettings).values({ userId: owner.id, locale: "ja" } as typeof userSettings.$inferInsert);
    await askForCode(owner.email, { lang: "ar" });
    await codeSentTo(http, owner.email);
    expect(emailsTo(http, owner.email)[0]!.html).toContain('lang="ja"');

    const other = unique();
    await knownAddress(other);
    await askForCode(other, { lang: "ar" });
    await codeSentTo(http, other);
    expect(emailsTo(http, other)[0]!.html).toContain('dir="rtl"');
  });
});

describe("a Gmail inbox on someone's account under another spelling", () => {
  it("gets the note, not a code, and no second account", async () => {
    const http = mockFetch();
    const plain = unique("gmail.com");
    const dotted = plain.replace("owner", "own.er");
    const someone = await createUser({ email: unique(), emailVerified: true });
    await addAddress(someone.id, plain);
    expect(await codeAccount(env, dotted)).toEqual({ kind: "attached", email: dotted });
    expect(await sendSignInCode(env, dotted, null)).toBe("attached");
    expect(emailsTo(http, dotted)[0]!.subject).toBe("Signing in to sendm8");
  });
});

describe("using a code", () => {
  async function codeFor(http: Http) {
    const owner = unique();
    await knownAddress(owner);
    await askForCode(owner);
    return { owner, code: await codeSentTo(http, owner) };
  }

  it("stores the code only as a keyed hash", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    const row = await env.DB.prepare("SELECT value FROM verification WHERE identifier = ?1").bind(codeIdentifier(owner)).first<{ value: string }>();
    expect(row!.value).toMatch(/^[0-9a-f]{64}:0$/);
    expect(row!.value).not.toContain(code);
  });

  it("refuses a wrong code, then works with the right one", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    const wrong = code === "000000" ? "111111" : "000000";
    expect(await errorOf(await useCode(owner, wrong))).toEqual({ status: 400, code: "invalid_code" });
    expect((await useCode(owner, code)).status).toBe(200);
    await signUpAlerted(http);
  });

  it("accepts the code with spaces or a dash in it, and refuses anything that isn't six digits", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    expect(await errorOf(await useCode(owner, "12345"))).toEqual({ status: 400, code: "invalid_code" });
    expect(await errorOf(await useCode(owner, "abcdef"))).toEqual({ status: 400, code: "invalid_code" });
    expect((await useCode(owner, `${code.slice(0, 3)} ${code.slice(3)}`)).status).toBe(200);
    await signUpAlerted(http);
  });

  it("stops after three wrong tries, even for the right code", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < getLimits(env).signInCodeAttempts; i++) expect((await errorOf(await useCode(owner, wrong))).code).toBe("invalid_code");
    expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "too_many_attempts" });
    expect(await usersWithEmail(owner)).toHaveLength(0);
  });

  it("refuses an expired code", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    await env.DB.prepare("UPDATE verification SET expires_at = ?1 WHERE identifier = ?2").bind(Date.now() - 1000, codeIdentifier(owner)).run();
    expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "code_expired" });
  });

  it("works once", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    expect((await useCode(owner, code)).status).toBe(200);
    await signUpAlerted(http);
    expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "invalid_code" });
  });

  it("only works for the address it was sent to", async () => {
    const http = mockFetch();
    const { code } = await codeFor(http);
    const other = unique();
    await knownAddress(other);
    expect(await errorOf(await useCode(other, code))).toEqual({ status: 400, code: "invalid_code" });
    expect(await usersWithEmail(other)).toHaveLength(0);
  });

  it("replaces the code sent before when a new one is asked for", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    await askForCode(owner);
    const second = await codeSentTo(http, owner, 2);
    if (second !== code) expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "invalid_code" });
    expect((await useCode(owner, second)).status).toBe(200);
    await signUpAlerted(http);
  });

  it("keeps the code before dead even once the new one is used up", async () => {
    // From the review: the plugin checks only the newest row, so the older code used to work again once
    // the newer row had taken its wrong tries and gone.
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    await askAndSettle(owner);
    const second = await codeSentTo(http, owner, 2);
    expect(await storedFor(owner)).toBe(1);
    const wrong = ["000000", "111111", "222222"].find((c) => c !== code && c !== second)!;
    for (let i = 0; i < getLimits(env).signInCodeAttempts; i++) await useCode(owner, wrong);
    expect((await errorOf(await useCode(owner, second))).code).toBe("too_many_attempts");
    expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "invalid_code" });
    expect(await usersWithEmail(owner)).toHaveLength(0);
  });

  it("keeps a code dead once a decoy has replaced it (the day's codes used up)", async () => {
    const http = mockFetch();
    const { owner, code } = await codeFor(http);
    await db()
      .insert(usageDaily)
      .values({ scope: "sign_in_code_inbox", scopeId: inboxKey(owner), day: dayKey(Date.now()), emails: getLimits(env).signInCodesPerInboxPerDay })
      .onConflictDoUpdate({ target: [usageDaily.scope, usageDaily.scopeId, usageDaily.day], set: { emails: getLimits(env).signInCodesPerInboxPerDay } });
    await askAndSettle(owner);
    expect(await storedFor(owner)).toBe(1);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i <= getLimits(env).signInCodeAttempts; i++) await useCode(owner, wrong);
    expect(await errorOf(await useCode(owner, code))).toEqual({ status: 400, code: "invalid_code" });
  });

  it("can't make a user through the plugin for an address sendm8 doesn't know, even with a real code", async () => {
    const stranger = unique("stranger.dev");
    const auth = getAuth(env);
    const otp = await auth.api.createVerificationOTP({ body: { email: stranger, type: "sign-in" } });
    const res = await auth.api.signInEmailOTP({ body: { email: stranger, otp }, headers: new Headers(), asResponse: true });
    expect(res.status).toBe(400);
    expect(sessionCookieFrom(res)).toBeNull();
    expect(await usersWithEmail(stranger)).toHaveLength(0);

    // Nor for an extra address on someone's account.
    const employee = await createUser({ email: unique("personal.dev"), emailVerified: true });
    const shared = unique("shared-mailbox.dev");
    await addAddress(employee.id, shared, true);
    const otp2 = await auth.api.createVerificationOTP({ body: { email: shared, type: "sign-in" } });
    const res2 = await auth.api.signInEmailOTP({ body: { email: shared, otp: otp2 }, headers: new Headers(), asResponse: true });
    expect(sessionCookieFrom(res2)).toBeNull();
    expect(await usersWithEmail(shared)).toHaveLength(0);
  });

  it("doesn't sign in to an account whose email was never verified", async () => {
    const http = mockFetch();
    const squatter = await createUser({ email: unique(), emailVerified: false });
    await knownAddress(squatter.email);
    await askForCode(squatter.email);
    await settled(squatter.email);
    expect(emailsTo(http, squatter.email)).toHaveLength(0);
  });
});

describe("trying codes under another spelling of the address asked with", () => {
  type Scenario = "account" | "new" | "attached" | "unknown";
  const SCENARIOS: Scenario[] = ["account", "new", "attached", "unknown"];

  /** Sets `base` up as the scenario says: an account's address, a confirmed one, an extra address, or nothing. */
  async function setUp(scenario: Scenario, base: string) {
    if (scenario === "account") await createUser({ email: base, emailVerified: true });
    if (scenario === "new") await knownAddress(base);
    if (scenario === "attached") await addAddress((await createUser({ email: unique("someone.dev"), emailVerified: true })).id, base, true);
  }

  /** What four wrong codes typed in for `tried` get, after a code was asked for with `asked`. */
  async function triesAfterAsking(http: Http, asked: string, tried: string) {
    await askForCode(asked);
    // The request's background work leaves a note of where its code (or decoy) went; once a real code is
    // stored, wait for its email too, so the wrong code is surely wrong and fetch is still faked when it's sent.
    const storedUnder = await waitFor(async () => (await codeAddressFor(asked)) ?? undefined);
    const row = await env.DB.prepare("SELECT value FROM verification WHERE identifier = ?1").bind(codeIdentifier(storedUnder)).first<{ value: string }>();
    const sent = row!.value.startsWith("decoy") ? [] : [await codeSentTo(http, storedUnder)];
    const wrong = ["000000", "111111"].find((c) => !sent.includes(c))!;
    const seen = [];
    for (let i = 0; i < 4; i++) seen.push((await errorOf(await useCode(tried, wrong))).code);
    return seen;
  }

  const codeAddressFor = async (asked: string) => {
    const key = `sign-in-ask-${ownedInbox(asked.toLowerCase()) ?? asked.toLowerCase()}`;
    return (await env.DB.prepare("SELECT value FROM verification WHERE identifier = ?1").bind(key).first<{ value: string }>())?.value ?? null;
  };

  it("answers the same whether the Gmail inbox has an account or not (asked dotted, tried plain)", async () => {
    // From the security review: an account's row used to be met from any spelling, a decoy only from the
    // one asked with, so four wrong tries told the two apart.
    const http = mockFetch();
    const withAccount = `kimsmith${Date.now()}${counter++}@gmail.com`;
    await createUser({ email: withAccount, emailVerified: true });
    const withoutAccount = `kimsmith${Date.now()}${counter++}@gmail.com`;
    const dotted = (plain: string) => `${plain.slice(0, 3)}.${plain.slice(3)}`;
    const a = await triesAfterAsking(http, dotted(withAccount), withAccount);
    const b = await triesAfterAsking(http, dotted(withoutAccount), withoutAccount);
    expect(a).toEqual(b);
    expect(a).toEqual(["invalid_code", "invalid_code", "invalid_code", "too_many_attempts"]);
  });

  for (const variant of ["gmail", "plus tag"] as const) {
    for (const pair of ["same spelling", "other spelling"] as const) {
      it(`answers the same for an account, a new address, an extra address and an unknown one (${variant}, ${pair})`, async () => {
        const http = mockFetch();
        const results: Record<string, string[]> = {};
        for (const scenario of SCENARIOS) {
          const name = `matrix${Date.now()}${counter++}`;
          const base = variant === "gmail" ? `${name}@gmail.com` : `${name}@matrix-co.dev`;
          const asked = variant === "gmail" ? `${name.slice(0, 2)}.${name.slice(2)}+site@googlemail.com` : `${name}+shop@matrix-co.dev`;
          await setUp(scenario, base);
          results[scenario] = await triesAfterAsking(http, asked, pair === "same spelling" ? asked : base);
        }
        expect(results.new, JSON.stringify(results)).toEqual(results.account);
        expect(results.attached, JSON.stringify(results)).toEqual(results.account);
        expect(results.unknown, JSON.stringify(results)).toEqual(results.account);
        // The inbox's latest code is met from every Gmail spelling; off Gmail a +tag is its own address.
        const meets = pair === "same spelling" || variant === "gmail";
        expect(results.account).toEqual(meets ? ["invalid_code", "invalid_code", "invalid_code", "too_many_attempts"] : Array(4).fill("invalid_code"));
      });
    }
  }

  it("makes a new account under the spelling its owner confirmed, whichever spelling asked", async () => {
    const http = mockFetch();
    const name = `confirmed${Date.now()}${counter++}`;
    const confirmed = `${name}@gmail.com`;
    await knownAddress(confirmed);
    const odd = `${name.slice(0, 4)}.${name.slice(4)}+x@googlemail.com`;
    expect(await codeAccount(env, odd)).toEqual({ kind: "new", email: confirmed });

    await askForCode(odd);
    const code = await codeSentTo(http, confirmed);
    expect(emailsTo(http, odd)).toHaveLength(0);
    expect((await useCode(odd, code)).status).toBe(200);
    await signUpAlerted(http);
    expect(await usersWithEmail(confirmed)).toHaveLength(1);
    expect(await usersWithEmail(odd)).toHaveLength(0);
  });

  it("keeps the typed address when the confirmed one is a +tag it owns but not the same mailbox", async () => {
    const base = unique("own-tags.dev");
    await knownAddress(base.replace("@", "+shop@"));
    expect(await codeAccount(env, base)).toEqual({ kind: "new", email: base });
  });
});

describe("what the answers give away", () => {
  const comparable = async (res: Response) => ({
    status: res.status,
    body: await res.text(),
    headers: [...res.headers].filter(([name]) => name !== "date").sort(),
  });

  it("answers a request for a code the same whether the address is known, on an account, unknown or refused", async () => {
    mockFetch();
    const known = unique();
    await knownAddress(known);
    const employee = await createUser({ email: unique("personal.dev"), emailVerified: true });
    const shared = unique("shared-mailbox.dev");
    await addAddress(employee.id, shared, true);
    const answers = [];
    for (const email of [known, employee.email, shared, unique("stranger.dev"), `x${counter++}@yopmail.com`]) {
      answers.push(await comparable(await askForCode(email)));
      await settled(email.toLowerCase() === employee.email ? employee.email : email);
    }
    for (const answer of answers.slice(1)) expect(answer).toEqual(answers[0]);
  });

  it("fails a code the same way for an address that got one and an address that didn't", async () => {
    const http = mockFetch();
    const known = unique();
    await knownAddress(known);
    const stranger = unique("stranger.dev");
    await askForCode(known);
    await askForCode(stranger);
    const code = await codeSentTo(http, known);
    await settled(stranger);
    const wrong = code === "000000" ? "111111" : "000000";

    const tries = async (email: string) => {
      const seen = [];
      for (let i = 0; i < getLimits(env).signInCodeAttempts + 1; i++) seen.push(await comparable(await useCode(email, wrong)));
      return seen;
    };
    expect(await tries(stranger)).toEqual(await tries(known));

    // Expiry looks the same too.
    await askAndSettle(known);
    await askAndSettle(stranger);
    await codeSentTo(http, known, 2);
    await env.DB.prepare("UPDATE verification SET expires_at = ?1 WHERE identifier IN (?2, ?3)").bind(Date.now() - 1000, codeIdentifier(known), codeIdentifier(stranger)).run();
    expect(await comparable(await useCode(stranger, wrong))).toEqual(await comparable(await useCode(known, wrong)));
  });

  it("answers a code for an address nobody asked about like a wrong code", async () => {
    mockFetch();
    expect(await errorOf(await useCode(unique("never-asked.dev"), "123456"))).toEqual({ status: 400, code: "invalid_code" });
  });
});

describe("sign-in code limits", () => {
  it("sends an inbox at most its daily codes, across its spellings; past that the last code stops working", async () => {
    const http = mockFetch();
    const name = `limits${counter++}`;
    const owner = `${name}@gmail.com`;
    await knownAddress(owner);
    const limit = getLimits(env).signInCodesPerInboxPerDay;
    // Asked under either spelling, each code goes to (and is stored under) the spelling the owner confirmed.
    for (let i = 1; i <= limit; i++) await askAndSettle(i % 2 ? owner : `${name}+site@gmail.com`);
    await waitFor(async () => emailsTo(http, owner).filter((e) => codeOf(e)).length === limit);
    const last = codeOf(emailsTo(http, owner).filter((e) => codeOf(e)).at(-1)!)!;

    await askAndSettle(`${name}+site@gmail.com`);
    expect(http.emails().filter((e) => codeOf(e))).toHaveLength(limit);
    expect(await errorOf(await useCode(owner, last))).toEqual({ status: 400, code: "invalid_code" });
  });

  it("keeps its own count, apart from the inbox's confirmation emails", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner);
    await db()
      .insert(usageDaily)
      .values({ scope: "confirm_inbox", scopeId: inboxKey(owner), day: dayKey(Date.now()), emails: getLimits(env).confirmationEmailsPerInboxPerDay });
    await askForCode(owner);
    await codeSentTo(http, owner);
  });

  it("sends no more than the instance's sign-in code emails for the day, keeps the rest of the budget, and tells the operator once", async () => {
    const http = mockFetch();
    const limit = getLimits(env).signInCodeEmailsPerDay;
    await db().insert(usageDaily).values({ scope: "sign_in_code_all", scopeId: "all", day: dayKey(Date.now()), emails: limit });
    const owners = [unique(), unique()];
    for (const owner of owners) {
      await knownAddress(owner);
      expect((await askForCode(owner)).status).toBe(200);
      await settled(owner);
    }
    const alerts = await waitFor(async () => {
      const sent = http.to("alerts.example.com").filter((r) => JSON.stringify(r.body).includes("Sign-in code emails used up"));
      return sent.length > 0 && sent;
    });
    for (const owner of owners) expect(emailsTo(http, owner)).toHaveLength(0);
    // Neither the inboxes' own counts nor the system budget were spent on codes that didn't go.
    const spent = await env.DB.prepare("SELECT scope, emails FROM usage_daily WHERE day = ?1 AND (scope = 'system_email' OR (scope = 'sign_in_code_inbox' AND scope_id IN (?2, ?3)))")
      .bind(dayKey(Date.now()), inboxKey(owners[0]!), inboxKey(owners[1]!))
      .all<{ scope: string; emails: number }>();
    expect(spent.results.filter((r) => r.emails > 0)).toEqual([]);
    expect(alerts).toHaveLength(1);
  });

  it("sends nothing once the system's emails for the day are used up", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner);
    await db().insert(usageDaily).values({ scope: "system_email", scopeId: "all", day: dayKey(Date.now()), emails: getLimits(env).systemEmailsPerDay });
    expect((await askForCode(owner)).status).toBe(200);
    await settled(owner);
    expect(emailsTo(http, owner)).toHaveLength(0);
  });

  it("counts each code against the system's daily emails", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner);
    await askForCode(owner);
    await codeSentTo(http, owner);
    const row = await db().select().from(usageDaily).where(eq(usageDaily.scope, "system_email")).get();
    expect(row!.emails).toBe(1);
  });

  it("limits requests per IP per day, whatever the address", async () => {
    mockFetch();
    const ip = randomIp();
    const ipHash = (await hashIp(env.IP_HASH_SECRET, ip))!;
    await db()
      .insert(usageDaily)
      .values({ scope: "sign_in_code_ip", scopeId: ipHash, day: dayKey(Date.now()), emails: getLimits(env).signInCodeRequestsPerIpPerDay });
    const known = unique();
    await knownAddress(known);
    for (const email of [known, unique("stranger.dev")]) expect(await errorOf(await askForCode(email, { ip }))).toEqual({ status: 429, code: "rate_limited" });
    expect(await storedFor(known)).toBe(0);
    expect((await askForCode(known)).status).toBe(200);
  });

  it("counts an IPv6 /64 as one IP, per day and per minute", async () => {
    // From the security review: each address in a /64 used to get its own allowance.
    mockFetch();
    const net = () => `2001:db8:${Math.floor(Math.random() * 0xffff).toString(16)}:${(counter++).toString(16)}`;
    const prefix = net();
    const [a, b] = [`${prefix}::1`, `${prefix}:0:0:0:2`];
    await db()
      .insert(usageDaily)
      .values({ scope: "sign_in_code_ip", scopeId: (await hashIp(env.IP_HASH_SECRET, ipNetwork(a)))!, day: dayKey(Date.now()), emails: getLimits(env).signInCodeRequestsPerIpPerDay });
    for (const ip of [a, b]) expect(await errorOf(await askForCode(unique("stranger.dev"), { ip }))).toEqual({ status: 429, code: "rate_limited" });
    expect((await askForCode(unique("stranger.dev"), { ip: `${net()}::1` })).status).toBe(200);

    // The per-minute limits too: twelve tries from twelve addresses in one /64.
    const tries = async () => {
      const other = net();
      const statuses: number[] = [];
      for (let i = 1; i <= 12; i++) statuses.push((await useCode(unique("stranger.dev"), "123456", { ip: `${other}::${i.toString(16)}` })).status);
      return statuses;
    };
    expect(await burstStatuses(tries)).toContain(429);
  });

  it("limits requests and tries per IP per minute where the rate limiter is bound", async () => {
    mockFetch();
    // Twelve from one IP: past the ten a minute, and short of the daily cap on asking.
    const burst = (send: (ip: string) => Promise<Response>) => async () => {
      const ip = randomIp();
      const statuses: number[] = [];
      for (let i = 0; i < 12; i++) statuses.push((await send(ip)).status);
      return statuses;
    };
    expect(await burstStatuses(burst((ip) => askForCode(unique("stranger.dev"), { ip })))).toContain(429);
    expect(await burstStatuses(burst((ip) => useCode(unique("stranger.dev"), "123456", { ip })))).toContain(429);
  });

  it("refuses requests from other sites", async () => {
    mockFetch();
    expect((await askForCode(unique(), { origin: "https://evil.example" })).status).toBe(403);
    expect((await askForCode(unique(), { origin: null })).status).toBe(403);
  });

  it("stores a decoy where no code goes, which expires like a code", async () => {
    mockFetch();
    const stranger = unique("stranger.dev");
    expect(await sendSignInCode(env, stranger, null)).toBe("none");
    const row = await env.DB.prepare("SELECT value, expires_at AS expiresAt FROM verification WHERE identifier = ?1").bind(codeIdentifier(stranger)).first<{ value: string; expiresAt: number }>();
    expect(row!.value).toBe("decoy:0");
    expect(row!.expiresAt - Date.now()).toBeGreaterThan(getLimits(env).signInCodeMinutes * 60_000 - 5000);
  });

  it("turns off with a limit of 0 codes per inbox, saying so for every address", async () => {
    const http = mockFetch();
    const owner = unique();
    await knownAddress(owner);
    const off = { ...env, LIMITS_JSON: JSON.stringify({ signInCodesPerInboxPerDay: 0 }) } as Env;
    const post = async (path: string, body: unknown) => {
      const ctx = createExecutionContext();
      const res = await worker.fetch(
        new Request(`https://sendm8.test/api/sign-in-code/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: "https://sendm8.test", "cf-connecting-ip": randomIp() },
          body: JSON.stringify(body),
        }),
        off,
        ctx,
      );
      await waitOnExecutionContext(ctx);
      return res;
    };
    expect(await errorOf(await post("send", { email: owner }))).toEqual({ status: 404, code: "sign_in_codes_off" });
    expect(await errorOf(await post("send", { email: unique("stranger.dev") }))).toEqual({ status: 404, code: "sign_in_codes_off" });
    expect(await errorOf(await post("verify", { email: owner, code: "123456" }))).toEqual({ status: 404, code: "sign_in_codes_off" });
    expect(emailsTo(http, owner)).toHaveLength(0);
    expect(await storedFor(owner)).toBe(0);
  });
});

describe("the email OTP plugin's own routes", () => {
  it("are all closed, so none of them sends mail or changes an account", async () => {
    for (const path of CLOSED_PLUGIN_PATHS) {
      for (const method of ["POST", "GET"]) {
        const res = await SELF.fetch(`https://sendm8.test/api/auth${path}`, {
          method,
          headers: { "content-type": "application/json", origin: "https://sendm8.test" },
          ...(method === "POST" && { body: JSON.stringify({ email: "someone@acme-co.dev", type: "sign-in", otp: "123456" }) }),
        });
        expect(res.status, `${method} ${path}`).toBe(404);
      }
    }
  });

  it("lists every route the plugin adds", () => {
    const routed = Object.values(getAuth(env).api)
      .map((endpoint) => (endpoint as { path?: string }).path)
      .filter((path): path is string => Boolean(path) && /otp/.test(path!));
    expect(routed.sort()).toEqual([...CLOSED_PLUGIN_PATHS].sort());
  });
});
