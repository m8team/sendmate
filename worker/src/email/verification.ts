import { and, eq } from "drizzle-orm";
import { getLimits } from "../config";
import type { Db } from "../db/client";
import { emailAddresses, user } from "../db/schema";
import { sha256Hex } from "../lib/crypto";
import { randomToken } from "../lib/secrets";
import { urls } from "../lib/urls";
import type { MovableForm } from "../pipeline/zero-signup";
import { claimSystemEmail } from "./budget";
import { sendSystemEmail } from "./sender";
import { isSuppressed } from "./suppression";
import { verificationEmail, type AskingAccount } from "./templates";

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 10 * 60 * 1000;

export type VerificationResult = "sent" | "budget_exhausted" | "send_failed" | "bounced";

/** Emails an address on `account` its link. `moving` is what its owner could move into that account (movableForms). */
export async function sendVerification(
  env: Env,
  db: Db,
  address: { id: string; email: string },
  account: AskingAccount & { id: string },
  moving: MovableForm[],
  now = Date.now(),
): Promise<VerificationResult> {
  // Nothing more goes to an address that bounced, so don't spend an email on it or start the resend wait.
  if (await isSuppressed(env.DB, address.email)) return "bounced";
  if (!(await claimSystemEmail(env.DB, getLimits(env), "account", account.id, now))) return "budget_exhausted";

  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  await db.update(emailAddresses).set({ tokenHash, tokenSentAt: now }).where(eq(emailAddresses.id, address.id));

  const result = await sendSystemEmail(env, {
    to: [address.email],
    ...verificationEmail({ email: address.email, account, moving, verifyUrl: urls.verifyEmail(env.APP_URL, token) }),
    idempotencyKey: `verify:${tokenHash}`,
  });
  return result.ok ? "sent" : "send_failed";
}

/**
 * The address a token was emailed to, expired or not, while it's still that address's latest token: a
 * newer link, confirming or declining replaces it. Only its hash is stored, so a token can't be made up.
 */
export async function findTokenAddress(db: Db, token: string) {
  const tokenHash = await sha256Hex(token);
  return (await db.select().from(emailAddresses).where(eq(emailAddresses.tokenHash, tokenHash)).get()) ?? null;
}

export const tokenExpired = (address: { tokenSentAt: number | null }, now = Date.now()) => !address.tokenSentAt || now - address.tokenSentAt > VERIFICATION_TTL_MS;

/** The address a live (unexpired) token belongs to, without using the token up. */
export async function findByToken(db: Db, token: string, now = Date.now()) {
  const address = await findTokenAddress(db, token);
  if (!address || tokenExpired(address, now)) return null;
  return address;
}

/** The dashboard address a live token is for, and the account that added it, without using the token up. */
export async function findVerification(db: Db, token: string, now = Date.now()) {
  const address = await findByToken(db, token, now);
  if (!address?.userId) return null;
  const account = await db.select({ id: user.id, email: user.email, emailVerified: user.emailVerified }).from(user).where(eq(user.id, address.userId)).get();
  return account ? { address, account } : null;
}

/**
 * Verifies a dashboard address. Returns null if the token is unknown or expired, or belongs to a
 * zero-signup confirmation (those go through /confirm so their forms get activated too).
 */
export async function consumeVerificationToken(db: Db, token: string, now = Date.now()) {
  const address = await findByToken(db, token, now);
  if (!address || address.userId === null) return null;
  // Conditional on the token, so a double press uses it once.
  const used = await db
    .update(emailAddresses)
    .set({ verifiedAt: address.verifiedAt ?? now, tokenHash: null, tokenSentAt: null })
    .where(and(eq(emailAddresses.id, address.id), eq(emailAddresses.tokenHash, address.tokenHash!)))
    .returning({ id: emailAddresses.id })
    .get();
  return used ? address : null;
}
