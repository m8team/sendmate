import { hmacHex } from "./crypto";

/**
 * Owner emails end with a link to pick their language. Owners without an account have nothing to sign
 * in with, so the link carries their address and a signature over it: it only changes the language of
 * emails to that address, and it doesn't expire, like an unsubscribe link.
 */
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const toBase64Url = (text: string) => btoa(String.fromCharCode(...encoder.encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (value: string) => decoder.decode(Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

const sign = async (env: Env, email: string) => (await hmacHex(env.BETTER_AUTH_SECRET, `language:${email}`)).slice(0, 32);

export async function languageUrl(env: Env, email: string): Promise<string> {
  return `${env.APP_URL}/language/${toBase64Url(email)}.${await sign(env, email)}`;
}

/** The address a language link was made for, or null if it was altered. */
export async function readLanguageToken(env: Env, token: string): Promise<string | null> {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  let email: string;
  try {
    email = fromBase64Url(encoded);
  } catch {
    return null;
  }
  const expected = await sign(env, email);
  // Compare every character, so the time taken says nothing about how much of a forgery was right.
  let diff = expected.length ^ signature.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (signature.charCodeAt(i) || 0);
  return diff === 0 ? email : null;
}
