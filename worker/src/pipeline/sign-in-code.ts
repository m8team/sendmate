import { DEFAULT_LOCALE, isLocale, type Locale } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { getAuth } from "../auth";
import { getLimits } from "../config";
import { getDb } from "../db/client";
import { userSettings, verification } from "../db/schema";
import { claimSignInCodeEmail } from "../email/budget";
import { sendSystemEmail } from "../email/sender";
import { isSuppressed } from "../email/suppression";
import { signInAttachedEmail, signInCodeEmail } from "../email/templates";
import { inboxKey } from "../lib/email-address";
import { newId } from "../lib/ids";
import { urls } from "../lib/urls";
import { accountUser, codeAccount, type CodeAccount } from "./code-account";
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
 * The address a code for `typed` is stored under: the account's own address when an account signs in with
 * this mailbox under another spelling (accountUser), otherwise the address as typed, lowercased. Both asking
 * for a code and using one go through this, so they always meet at the same row.
 */
export async function codeAddress(env: Env, typed: string): Promise<string> {
  const email = typed.trim().toLowerCase();
  return (await accountUser(env, email))?.email ?? email;
}

/**
 * Stands in for a code where none is sent: an unknown address, one that belongs to an account, or one whose
 * day's codes are used up. A decoy is stored where a code would be and behaves like one when someone tries
 * to use it (wrong, too many tries, expired), except that nothing ever matches it. So trying a code says
 * nothing about whether sendm8 knows the address. It replaces any code sent before.
 */
async function storeDecoy(env: Env, email: string, now: number) {
  await getDb(env)
    .insert(verification)
    .values({
      id: newId(),
      identifier: codeIdentifier(email),
      value: `${DECOY}:0`,
      expiresAt: new Date(now + getLimits(env).signInCodeMinutes * 60_000),
      createdAt: new Date(now),
      updatedAt: new Date(now),
    });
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
  const sendable =
    account.kind !== "none" && !(await isSuppressed(env.DB, account.email)) && (await claimSignInCodeEmail(env.DB, getLimits(env), inboxKey(account.email), now));
  if (!sendable || account.kind === "attached") {
    await storeDecoy(env, account.email, now);
    if (!sendable) return "none";
    await sendSystemEmail(env, {
      to: [account.email],
      ...signInAttachedEmail({ email: account.email, signInUrl: urls.signIn(env.APP_URL), locale: await emailLocale(env, account, pageLocale) }),
    });
    return "attached";
  }

  const code = await getAuth(env).api.createVerificationOTP({ body: { email: account.email, type: "sign-in" } });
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
  const auth = getAuth(env);
  const otp = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
  const res = await auth.api.signInEmailOTP({ body: { email, otp }, headers, asResponse: true });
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
