import { hmacHex } from "./crypto";

/**
 * "Spam" and "Not spam" links in owner emails: a notification's "Mark as spam", a spam summary's "Not
 * spam". Signed like the status link, so they work without a session for owners with no account. The
 * token is `<action>.<submission id>.<expiry>.<signature>`: it moves that one message one way and nothing
 * else, and can't be made up or altered without the server's secret. Opening it only shows a page with
 * a button (routes/verdict.ts), so a mail scanner that follows links changes nothing.
 *
 * Why it expires: emails get forwarded, and the link travels with the body. Thirty days is as long as
 * spam is kept (spamRetentionDays), so a "Not spam" link lasts as long as the message it would rescue,
 * and a notification is answered within days if at all. After that, an old forwarded email can't move
 * anything.
 */
export const VERDICT_LINK_TTL_DAYS = 30;
const TTL_MS = VERDICT_LINK_TTL_DAYS * 86_400_000;

/** Where the link puts the message: `spam`, or `not_spam` (the inbox). */
export type VerdictAction = "spam" | "not_spam";
const ACTIONS: readonly VerdictAction[] = ["spam", "not_spam"];
const SUBMISSION_ID = /^[0-9a-z]{26}$/;

const sign = async (env: Pick<Env, "BETTER_AUTH_SECRET">, payload: string) => (await hmacHex(env.BETTER_AUTH_SECRET, `verdict:${payload}`)).slice(0, 32);

export async function verdictUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, action: VerdictAction, submissionId: string, now = Date.now()): Promise<string> {
  const payload = `${action}.${submissionId}.${(now + TTL_MS).toString(36)}`;
  return `${env.APP_URL}/verdict/${payload}.${await sign(env, payload)}`;
}

/** What a verdict token does and to which submission; "expired" for a genuine one past its time; null if it was altered or made up. */
export async function readVerdictToken(
  env: Pick<Env, "BETTER_AUTH_SECRET">,
  token: string,
  now = Date.now(),
): Promise<{ action: VerdictAction; submissionId: string } | "expired" | null> {
  const [action, submissionId, expiry, signature, ...rest] = token.split(".");
  if (!action || !submissionId || !expiry || !signature || rest.length || !ACTIONS.includes(action as VerdictAction) || !SUBMISSION_ID.test(submissionId)) return null;
  const expected = await sign(env, `${action}.${submissionId}.${expiry}`);
  // Compare every character, so the time taken says nothing about how much of a forgery was right.
  let diff = expected.length ^ signature.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (signature.charCodeAt(i) || 0);
  if (diff !== 0) return null;
  return parseInt(expiry, 36) > now ? { action: action as VerdictAction, submissionId } : "expired";
}
