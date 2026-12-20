import { hmacHex } from "./crypto";

/**
 * One-click unsubscribe (RFC 8058) for owner emails. The `List-Unsubscribe` link carries what it stops and
 * the address it stops it for, signed like the language link, so it works without a session and can't be
 * altered to reach another address. It doesn't expire: an unsubscribe link has to keep working. A mail
 * client sends it as a POST; a GET only shows a page with a button, so a link scanner changes nothing.
 *
 * - `confirmation`: the confirmation email and its reminder to a no-account address. The same as "Not me"
 *   while the address is unconfirmed (pipeline/unsubscribe.ts). These are the emails a stranger can cause,
 *   so they carry the header: Unsubscribe is a better button for that reader than Report spam.
 * - `notifications`: stops every email channel sending to the address. What a confirmation link does once
 *   the address is confirmed. Notification and digest emails don't carry the header themselves: one click
 *   in a mail client would silently stop every form's email, and an owner with no account has no dashboard
 *   to turn it back on.
 */
export type UnsubscribeKind = "notifications" | "confirmation";

const KINDS: readonly UnsubscribeKind[] = ["notifications", "confirmation"];

const sign = async (env: Pick<Env, "BETTER_AUTH_SECRET">, kind: UnsubscribeKind, addressId: string) =>
  (await hmacHex(env.BETTER_AUTH_SECRET, `unsubscribe:${kind}:${addressId}`)).slice(0, 32);

export async function unsubscribeUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, kind: UnsubscribeKind, addressId: string): Promise<string> {
  return `${env.APP_URL}/unsubscribe/${kind}.${addressId}.${await sign(env, kind, addressId)}`;
}

/** The headers that put an unsubscribe button in the mail client, for an email to the address with this id. */
export async function unsubscribeHeaders(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, kind: UnsubscribeKind, addressId: string): Promise<Record<string, string>> {
  return { "List-Unsubscribe": `<${await unsubscribeUrl(env, kind, addressId)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

/** What an unsubscribe link stops and for which address id, or null if it was altered. */
export async function readUnsubscribeToken(env: Pick<Env, "BETTER_AUTH_SECRET">, token: string): Promise<{ kind: UnsubscribeKind; addressId: string } | null> {
  const [kind, addressId, signature, extra] = token.split(".");
  if (!kind || !addressId || !signature || extra !== undefined || !KINDS.includes(kind as UnsubscribeKind)) return null;
  const expected = await sign(env, kind as UnsubscribeKind, addressId);
  // Compare every character, so the time taken says nothing about how much of a forgery was right.
  let diff = expected.length ^ signature.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (signature.charCodeAt(i) || 0);
  return diff === 0 ? { kind: kind as UnsubscribeKind, addressId } : null;
}
