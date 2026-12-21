import { hmacHex } from "./crypto";
import { FORM_ID_PATTERN } from "./ids";

/**
 * The private status link for a no-account form waiting for its owner to confirm. A JSON response to a
 * post to that form carries one, so the AI assistant that set the form up can see whether the owner has
 * confirmed without sending another message. The token is `<form id>.<expiry>.<signature>`: it works for
 * that one form only, can't be made up without the server's secret, and stops working after a week.
 *
 * Why it expires: owners who confirm do so within minutes, and almost nobody after a day, so a week covers
 * any assistant's session with room to spare. A link that lives on in a chat log or a commit would
 * otherwise keep telling whoever finds it whether the owner said "Not me". A fresh link comes with every
 * JSON response while the form still waits.
 */
export const STATUS_LINK_TTL_MS = 7 * 86_400_000;

const sign = async (env: Pick<Env, "BETTER_AUTH_SECRET">, payload: string) => (await hmacHex(env.BETTER_AUTH_SECRET, `status:${payload}`)).slice(0, 32);

/** A list's link sits under `/l/status/`, beside its endpoint; both paths answer for any token (index.ts). */
export async function statusUrl(env: Pick<Env, "BETTER_AUTH_SECRET" | "APP_URL">, formId: string, now = Date.now(), kind: "form" | "list" = "form"): Promise<string> {
  const payload = `${formId}.${(now + STATUS_LINK_TTL_MS).toString(36)}`;
  return `${env.APP_URL}/${kind === "list" ? "l" : "f"}/status/${payload}.${await sign(env, payload)}`;
}

/** The form a status token was made for; "expired" for a genuine one past its time; null if it was altered or made up. */
export async function readStatusToken(env: Pick<Env, "BETTER_AUTH_SECRET">, token: string, now = Date.now()): Promise<string | "expired" | null> {
  const [formId, expiry, signature, ...rest] = token.split(".");
  if (!formId || !expiry || !signature || rest.length || !FORM_ID_PATTERN.test(formId)) return null;
  const expected = await sign(env, `${formId}.${expiry}`);
  // Compare every character, so the time taken says nothing about how much of a forgery was right.
  let diff = expected.length ^ signature.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (signature.charCodeAt(i) || 0);
  if (diff !== 0) return null;
  return parseInt(expiry, 36) > now ? formId : "expired";
}
