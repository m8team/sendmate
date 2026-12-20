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
 * - `form`: "Stop emails for this form", a link at the foot of a no-account form's notifications. Signed
 *   for one email channel, not an address: it turns that one form's emails off, and back on, and nothing else.
 * - `list`: "Stop these summaries", a link at the foot of a no-account list's daily summary. Signed for one
 *   list: it turns that list's summaries off, and back on, and nothing else. The summary carries no
 *   List-Unsubscribe header: that's only for the confirmation and its reminder.
 */
export type UnsubscribeKind = "notifications" | "confirmation" | "form" | "list";

const KINDS: readonly UnsubscribeKind[] = ["notifications", "confirmation", "form", "list"];

const sign = async (env: Pick<Env, "BETTER_AUTH_SECRET">, kind: UnsubscribeKind, id: string) =>
  (await hmacHex(env.BETTER_AUTH_SECRET, `unsubscribe:${kind}:${id}`)).slice(0, 32);

export async function unsubscribeUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, kind: UnsubscribeKind, addressId: string): Promise<string> {
  return `${env.APP_URL}/unsubscribe/${kind}.${addressId}.${await sign(env, kind, addressId)}`;
}

/** "Stop emails for this form": the page that turns one no-account form's email channel off or on (routes/unsubscribe.ts). */
export function formEmailsUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, channelId: string): Promise<string> {
  return unsubscribeUrl(env, "form", channelId);
}

/** "Stop these summaries": the page that turns one no-account list's daily summaries off or on (routes/unsubscribe.ts). */
export function listSummariesUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, listId: string): Promise<string> {
  return unsubscribeUrl(env, "list", listId);
}

/** The headers that put an unsubscribe button in the mail client, for an email to the address with this id. */
export async function unsubscribeHeaders(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, kind: UnsubscribeKind, addressId: string): Promise<Record<string, string>> {
  return { "List-Unsubscribe": `<${await unsubscribeUrl(env, kind, addressId)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

/** What an unsubscribe link stops: for which address id, for a `form` link which email channel, for a `list` link which list. Null if it was altered. */
export async function readUnsubscribeToken(
  env: Pick<Env, "BETTER_AUTH_SECRET">,
  token: string,
): Promise<{ kind: "notifications" | "confirmation"; addressId: string } | { kind: "form"; channelId: string } | { kind: "list"; listId: string } | null> {
  const [kind, addressId, signature, extra] = token.split(".");
  if (!kind || !addressId || !signature || extra !== undefined || !KINDS.includes(kind as UnsubscribeKind)) return null;
  const expected = await sign(env, kind as UnsubscribeKind, addressId);
  // Compare every character, so the time taken says nothing about how much of a forgery was right.
  let diff = expected.length ^ signature.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (signature.charCodeAt(i) || 0);
  if (diff !== 0) return null;
  if (kind === "form") return { kind, channelId: addressId };
  if (kind === "list") return { kind, listId: addressId };
  return { kind: kind as "notifications" | "confirmation", addressId };
}
