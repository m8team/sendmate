import { DEFAULT_LOCALE, isLocale, type Locale } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { getAuth } from "../auth";
import { getLimits } from "../config";
import { getDb } from "../db/client";
import { userSettings, verification } from "../db/schema";
import { claimSignInCodeEmail } from "../email/budget";
import { sendSystemEmail } from "../email/sender";
import { suppressedAmong } from "../email/suppression";
import { signInAttachedEmail, signInCodeEmail } from "../email/templates";
import { inboxKey, ownedInbox } from "../lib/email-address";
import { newId } from "../lib/ids";
import { dayKey } from "../lib/time";
import { urls } from "../lib/urls";
import { alertSignInCodesCapped } from "../ops/events";
import { codeAccount, type CodeAccount } from "./code-account";
import { addressLocale } from "./zero-signup";

/**
 * Where the email OTP plugin keeps the sign-in code for an address (its toOTPIdentifier("sign-in", email),
 * which it doesn't export). Decoys go under the same name; a test fails if the plugin ever renames it.
 */
export const codeIdentifier = (email: string) => `sign-in-otp-${email}`;

/**
 * The value a decoy holds instead of a code's hash, with the plugin's ":attempts" after it. A hash is 64 hex
 * characters, so no code ever matches it.
 */
const DECOY = "decoy";

/**
 * Where a request for a code leaves word of the address its code (or decoy) went under: one per inbox, so
 * every spelling of a Gmail inbox finds it. Other addresses are their own key (ownedInbox is null for a
 * tagged address off Gmail, which may be a mailbox of its own).
 */
const askKey = (typed: string) => {
  const email = typed.trim().toLowerCase();
  return `sign-in-ask-${ownedInbox(email) ?? email}`;
};

/**
 * Notes, for the inbox `typed` lands in, the address its latest code or decoy is stored under (codeAccount's
 * `email`, which can be another spelling: the account's own, or the confirmed one). Replaces any earlier note.
 */
async function rememberAsk(env: Env, typed: string, storedUnder: string, now: number) {
  const identifier = askKey(typed);
  const expiresAt = now + getLimits(env).signInCodeMinutes * 60_000;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM verification WHERE identifier = ?1").bind(identifier),
    env.DB.prepare("INSERT INTO verification (id, identifier, value, expires_at, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)").bind(
      newId(),
      identifier,
      storedUnder,
      expiresAt,
      now,
    ),
  ]);
}

/**
 * The address a code typed in for `typed` is checked against: where the inbox's latest request stored its
 * code or decoy, whichever spelling is typed now, else the address as typed. It looks nothing else up, and
 * reads the note even once it has expired (the row it points to expired with it, and says so), so trying
 * codes answers the same whether or not the address has an account, under any spelling.
 */
export async function codeAddress(env: Env, typed: string): Promise<string> {
  const note = await env.DB.prepare("SELECT value FROM verification WHERE identifier = ?1 ORDER BY created_at DESC LIMIT 1")
    .bind(askKey(typed))
    .first<{ value: string }>();
  return note?.value ?? typed.trim().toLowerCase();
}

/**
 * Stands in for a code where none is sent: an unknown address, one that belongs to an account, or one whose
 * day's codes are used up. A decoy is stored where a code would be and behaves like one when someone tries
 * to use it (wrong, too many tries, expired), except that nothing ever matches it. So trying a code says
 * nothing about whether sendm8 knows the address. It replaces any code sent before.
 */
async function storeDecoy(env: Env, email: string, now: number) {
  const db = getDb(env);
  await db.batch([
    db.delete(verification).where(eq(verification.identifier, codeIdentifier(email))),
    db.insert(verification).values({
      id: newId(),
      identifier: codeIdentifier(email),
      value: `${DECOY}:0`,
      expiresAt: new Date(now + getLimits(env).signInCodeMinutes * 60_000),
      createdAt: new Date(now),
      updatedAt: new Date(now),
    }),
  ]);
}

/**
 * A new code for `email`, replacing every earlier one. The plugin only adds a row and checks the newest, so
 * an older code would come back to life once the newer row was used up: the earlier rows go first.
 */
async function newCode(env: Env, email: string): Promise<string> {
  await getDb(env).delete(verification).where(eq(verification.identifier, codeIdentifier(email)));
  return getAuth(env).api.createVerificationOTP({ body: { email, type: "sign-in" } });
}

/**
 * Whether a sign-in email to `email` would go to an inbox that bounced or complained. Suppressions are kept
 * by exact address, so this also asks about the spelling typed and the inbox's plain spelling (a Gmail
 * inbox that complained at kimsmith@ mustn't get codes at k.imsmith@). Only for sign-in emails: confirmations
 * go by the exact address, as before.
 */
async function inboxSuppressed(env: Env, email: string, typed: string): Promise<boolean> {
  const spellings = [email, typed.trim().toLowerCase(), ownedInbox(email)].filter((s): s is string => Boolean(s));
  return (await suppressedAmong(env.DB, [...new Set(spellings)])).size > 0;
}

/** The language to write in: the account's, else the one stored on the address's forms, else the page's. */
async function emailLocale(env: Env, account: CodeAccount, pageLocale: Locale | null): Promise<Locale> {
  if (account.kind === "user") {
    const settings = await getDb(env).select({ locale: userSettings.locale }).from(userSettings).where(eq(userSettings.userId, account.userId)).get();
    if (isLocale(settings?.locale)) return settings.locale;
  }
  return (await addressLocale(env, account.email)) ?? pageLocale ?? DEFAULT_LOCALE;
}

/**
 * Everything a request for a code does after the page has had its answer (routes/sign-in-code.ts runs it
 * in waitUntil, so whether anything is sent can't show in the answer or its timing). Sends a code to an
 * address codeAccount() lets sign in, a note to one that's on someone's account, and nothing otherwise;
 * either email only while the inbox has codes left today and the system has emails left. Wherever no code
 * goes, a decoy takes its place. Returns what it did, for tests.
 */
export async function sendSignInCode(env: Env, typed: string, pageLocale: Locale | null, now = Date.now()): Promise<"code" | "attached" | "none"> {
  const account = await codeAccount(env, typed);
  const limits = getLimits(env);
  const claimed = account.kind !== "none" && !(await inboxSuppressed(env, account.email, typed)) ? await claimSignInCodeEmail(env.DB, limits, inboxKey(account.email), now) : null;
  if (claimed === "codes") alertSignInCodesCapped(env, limits.signInCodeEmailsPerDay, dayKey(now));
  const sendable = claimed === "ok";
  if (!sendable || account.kind === "attached") {
    await storeDecoy(env, account.email, now);
    await rememberAsk(env, typed, account.email, now);
    if (!sendable) return "none";
    await sendSystemEmail(env, {
      to: [account.email],
      ...signInAttachedEmail({ email: account.email, signInUrl: urls.signIn(env.APP_URL), locale: await emailLocale(env, account, pageLocale) }),
    });
    return "attached";
  }

  const code = await newCode(env, account.email);
  await rememberAsk(env, typed, account.email, now);
  await sendSystemEmail(env, {
    to: [account.email],
    ...signInCodeEmail({ email: account.email, code, minutes: getLimits(env).signInCodeMinutes, locale: await emailLocale(env, account, pageLocale) }),
  });
  return "code";
}

/**
 * Makes the account for an address with none, whose mail the visitor has just proven they read some other
 * way (the button after confirming a form: pipeline/open-dashboard.ts), and signs in to it, through the same
 * sign-in a code goes through, so the user it makes and the cookies it sets are exactly a code's. Only for an
 * address codeAccount() calls `new`; the caller checks. The code is made and used here and never leaves the Worker.
 */
export async function signInAsKnownAddress(env: Env, headers: Headers, email: string): Promise<Response | null> {
  const otp = await newCode(env, email);
  const res = await getAuth(env).api.signInEmailOTP({ body: { email, otp }, headers, asResponse: true });
  return res.ok ? res : null;
}

export type CodeError = "invalid_code" | "code_expired" | "too_many_attempts";

/**
 * Signs in with a code, through the email OTP plugin's own sign-in (asked on the server: its route is
 * closed), which checks the code, makes the user if there isn't one yet and sets the session cookies as an
 * OAuth sign-in does. Returns Better Auth's response, whose Set-Cookie the caller passes on, or why it failed.
 * A decoy fails exactly as a wrong code does.
 */
export async function signInWithCode(env: Env, headers: Headers, typed: string, code: string): Promise<{ ok: true; res: Response } | { ok: false; error: CodeError }> {
  const email = await codeAddress(env, typed);
  const res = await getAuth(env).api.signInEmailOTP({ body: { email, otp: code }, headers, asResponse: true });
  if (res.ok) return { ok: true, res };
  const body = (await res.json().catch(() => null)) as { code?: string } | null;
  return { ok: false, error: body?.code === "OTP_EXPIRED" ? "code_expired" : body?.code === "TOO_MANY_ATTEMPTS" ? "too_many_attempts" : "invalid_code" };
}
