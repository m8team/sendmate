import { waitUntil } from "cloudflare:workers";
import { sharedMailDomain } from "@sendm8/shared";
import { and, eq } from "drizzle-orm";
import { getLimits } from "../config";
import type { BatchItem, Db, FormRow } from "../db/client";
import { usageDaily } from "../db/schema";
import { hmacHex } from "../lib/crypto";
import { captureError } from "../ops/errors";
import { alertDomainFormsPaused } from "../ops/events";
import { SubmitError } from "./errors";

/**
 * A per-domain limit on new no-account endpoints. Opening one emails its owner address a confirmation, so a
 * script can work through a company's likely addresses (info@, sales@, bookings@) and email each of them. On
 * 29 Dec 2026 one opened 9 at one company in 12 minutes, the last 4 each from a different network, so the
 * per-IP limit didn't hold; and the mailboxes existed, so the bounce breaker (bounce-breaker.ts) had nothing
 * to go on. Once newFormsPerDomainPerHour addresses at a domain have opened an endpoint within an hour, the
 * next is refused: nothing is stored and nobody is emailed. Existing endpoints carry on as before.
 *
 * An address its owner confirms, or signs in to claim, gives its place back (freeDomainForm), so someone
 * setting up a form for each of their own addresses is never held up as long as they confirm as they go. A
 * script guessing addresses can't read their mail.
 *
 * Domains where unrelated people have addresses never count (sharedMailDomain).
 *
 * Counted in usage_daily as scope `domain_forms`: a row per address, its scope id `<domain> <keyed hash of
 * the address>` and its day the minute it opened, which the daily cleanup removes as it does hourKey rows.
 * Counting addresses, not requests, means several first messages to one new form at once count once.
 */
export const DOMAIN_FORMS_SCOPE = "domain_forms";

const HOUR_MS = 3600_000;
const minuteKey = (ms: number) => new Date(ms).toISOString().slice(0, 16);

/** The domain an address counts against, or null when it isn't one organisation's. */
export function companyDomain(address: string): string | null {
  const at = address.lastIndexOf("@");
  const domain = address
    .slice(at + 1)
    .trim()
    .toLowerCase()
    .replace(/\.+$/, "");
  return at < 1 || !domain || sharedMailDomain(domain) ? null : domain;
}

async function rowFor(env: Env, domain: string, address: string) {
  const local = address.slice(0, address.lastIndexOf("@")).trim().toLowerCase();
  return `${domain} ${(await hmacHex(env.IP_HASH_SECRET, `domain_forms:${local}@${domain}`)).slice(0, 32)}`;
}

/**
 * Counts a new endpoint for `address` against its domain's hour. False, with nothing counted, when that many
 * other addresses there already opened one: refusals don't add to the count, so they can't keep it full. One
 * statement, so requests at the same moment can't both take the last place.
 */
export async function claimDomainForm(env: Env, address: string, now: number): Promise<boolean> {
  const limit = getLimits(env).newFormsPerDomainPerHour;
  const domain = companyDomain(address);
  if (limit <= 0 || !domain) return true;
  let claimed: boolean;
  try {
    claimed = await claim(env, domain, address, limit, now);
  } catch (error) {
    // Better one endpoint too many than a message lost because a count failed.
    waitUntil(captureError(env, error, { where: "domain forms" }));
    return true;
  }
  if (!claimed) alertDomainFormsPaused(env, domain, limit);
  return claimed;
}

async function claim(env: Env, domain: string, address: string, limit: number, now: number): Promise<boolean> {
  // The domain's rows are those from "<domain> " up to "<domain>!", the next character after a space.
  const row = await env.DB.prepare(
    `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails)
     SELECT ?1, ?2, ?3, 0, 1
     WHERE (SELECT count(DISTINCT scope_id) FROM usage_daily
            WHERE scope = ?1 AND scope_id >= ?4 || ' ' AND scope_id < ?4 || '!' AND day > ?5 AND scope_id <> ?2) < ?6
     ON CONFLICT (scope, scope_id, day) DO UPDATE SET emails = emails + 1
     RETURNING emails`,
  )
    .bind(DOMAIN_FORMS_SCOPE, await rowFor(env, domain, address), minuteKey(now), domain, minuteKey(now - HOUR_MS), limit)
    .first<{ emails: number }>();
  return row !== null;
}

/** Gives back what claimDomainForm counted, when no new endpoint came of it. */
export async function releaseDomainForm(env: Env, address: string, now: number): Promise<void> {
  const domain = companyDomain(address);
  if (!domain) return;
  await env.DB.prepare("DELETE FROM usage_daily WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
    .bind(DOMAIN_FORMS_SCOPE, await rowFor(env, domain, address), minuteKey(now))
    .run();
}

/**
 * The statement that gives an address's place back once its owner has confirmed or claimed it, for the batch
 * that does so. None when there's no place to give: it's not a company's, or its forms are over an hour old. A
 * list, since a statement returned from an async function by itself would run on the spot.
 */
export async function freeDomainForm(env: Env, db: Db, address: string, opened: Pick<FormRow, "createdAt">[], now: number): Promise<BatchItem[]> {
  const domain = companyDomain(address);
  if (!domain || !opened.some((form) => form.createdAt > now - HOUR_MS)) return [];
  return [db.delete(usageDaily).where(and(eq(usageDaily.scope, DOMAIN_FORMS_SCOPE), eq(usageDaily.scopeId, await rowFor(env, domain, address))))];
}

/** The refusal. An hour is the longest it can last. */
export function domainFormsError(message: string): SubmitError {
  const error = new SubmitError(429, "domain_forms_paused", message);
  error.retryAfter = HOUR_MS / 1000;
  return error;
}
