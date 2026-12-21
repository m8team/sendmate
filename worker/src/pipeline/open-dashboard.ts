import { getLimits } from "../config";
import { getDb } from "../db/client";
import { verification } from "../db/schema";
import { sha256Hex } from "../lib/crypto";
import { newId, randomId } from "../lib/ids";

/**
 * The "Open your dashboard" button on the page that follows confirming a no-account form (routes/confirm.ts),
 * for an address with no account yet. Confirming proves the visitor reads the address's mail, as much as
 * typing in a code does, so the page can make the account and sign them in without a second email. Never for
 * an address an account already signs in with (see nextStep there). Only from that page, once, for a few minutes:
 *
 * - The button carries a random ticket (260 bits). Only its hash is stored, under `open-dashboard:<hash>`,
 *   with the address it signs in as. The confirm link itself isn't involved: it's spent by the time the
 *   ticket exists, so opening the link again (or a scanner opening it) can't make another.
 * - The ticket is tied to the browser that confirmed: the same response sets a random value in an HttpOnly,
 *   SameSite=Strict cookie scoped to the button's path, and the ticket stores that value's hash. A ticket
 *   copied out of the page is no use in another browser, and another site can't press the button for you.
 * - Using it deletes it in the same statement that reads it, so it works once, and it expires with a
 *   sign-in code (signInCodeMinutes).
 */
export const OPEN_DASHBOARD_PATH = "/confirm/sign-in";
export const OPEN_DASHBOARD_COOKIE = "sendm8_open_dashboard";

const identifier = async (ticket: string) => `open-dashboard:${await sha256Hex(ticket)}`;

/** Makes a ticket for `email`. Returns it with the browser value to set as OPEN_DASHBOARD_COOKIE. */
export async function issueTicket(env: Env, email: string, now = Date.now()): Promise<{ ticket: string; browser: string }> {
  const ticket = randomId(52);
  const browser = randomId(52);
  await getDb(env)
    .insert(verification)
    .values({
      id: newId(),
      identifier: await identifier(ticket),
      value: JSON.stringify({ email, browser: await sha256Hex(browser) }),
      expiresAt: new Date(now + getLimits(env).signInCodeMinutes * 60_000),
      createdAt: new Date(now),
      updatedAt: new Date(now),
    });
  return { ticket, browser };
}

/**
 * Spends a ticket: the address it signs in as, or null when it's unknown, used, expired or from another
 * browser. It's spent whatever the outcome, so a wrong browser value can't be retried against it.
 */
export async function spendTicket(env: Env, ticket: string, browser: string | undefined, now = Date.now()): Promise<string | null> {
  if (!ticket || ticket.length > 100) return null;
  const row = await env.DB.prepare("DELETE FROM verification WHERE identifier = ?1 RETURNING value, expires_at AS expiresAt")
    .bind(await identifier(ticket))
    .first<{ value: string; expiresAt: number }>();
  if (!row || row.expiresAt <= now || !browser) return null;
  const stored = JSON.parse(row.value) as { email: string; browser: string };
  return stored.browser === (await sha256Hex(browser)) ? stored.email : null;
}

/** The browser cookie, for `maxAge` seconds (0 clears it). */
export function ticketCookie(requestUrl: string, value: string, maxAge: number): string {
  return [`${OPEN_DASHBOARD_COOKIE}=${value}`, `Path=${OPEN_DASHBOARD_PATH}`, "HttpOnly", "SameSite=Strict", `Max-Age=${maxAge}`, requestUrl.startsWith("https:") ? "Secure" : null]
    .filter(Boolean)
    .join("; ");
}

export function ticketCookieFrom(cookieHeader: string | null | undefined): string | undefined {
  for (const part of (cookieHeader ?? "").split(/;\s*/)) {
    if (part.startsWith(`${OPEN_DASHBOARD_COOKIE}=`)) return part.slice(OPEN_DASHBOARD_COOKIE.length + 1) || undefined;
  }
  return undefined;
}
