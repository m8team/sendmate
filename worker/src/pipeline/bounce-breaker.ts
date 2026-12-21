import { bigMailProvider } from "@sendm8/shared";
import { getLimits } from "../config";
import { claimCount } from "../email/budget";
import { dayKey } from "../lib/time";
import { alertDomainBouncing } from "../ops/events";
import { SubmitError } from "./errors";

/**
 * A per-domain breaker on new no-account endpoints. Opening one sends its owner address a confirmation, and
 * a script can open them for addresses that don't exist: on 21 Dec 2026 one opened 20 on two company domains
 * through residential proxies (33 IPs), so no per-IP limit held, and 19 of the confirmations hard-bounced.
 * Bounces are what such a run leaves behind, so once a domain's reach bouncesPerDomainPerDay in a UTC day,
 * no new endpoint opens for an address there until the next day. Existing endpoints, and the forms already
 * confirmed there, carry on as before.
 *
 * Counted in usage_daily as scope `bounce_domain`, scope id the domain, in the `emails` column as claimCount
 * counts. Every hard bounce or complaint Resend reports counts, whichever email it was: only sendm8's own
 * emails reach this webhook (a form's own Resend key reports to its owner's account), its events don't say
 * which email bounced, and a domain that bounces our mail twice in a day is no place to open new endpoints
 * whatever the email was. Big mail providers never count: their bounces say nothing about the domain, and
 * pausing them would pause a large share of everyone's new endpoints.
 */
export const BOUNCE_DOMAIN_SCOPE = "bounce_domain";

/**
 * The domain of an address, matched as the blocklist's `email_domain` is: lowercased, without trailing dots
 * (`Sales@Example.COM.` is example.com). Null when there's no domain, or it's a big mail provider's.
 */
export function bounceDomain(address: string): string | null {
  const at = address.lastIndexOf("@");
  const domain = address
    .slice(at + 1)
    .trim()
    .toLowerCase()
    .replace(/\.+$/, "");
  if (at < 1 || !domain || bigMailProvider(domain)) return null;
  return domain;
}

/**
 * Counts one hard bounce or complaint from `address`'s domain. The one that reaches the day's limit alerts
 * the operator (once a domain a day). Past the limit nothing more is written.
 */
export async function countDomainBounce(env: Env, address: string, now = Date.now()): Promise<void> {
  const limit = getLimits(env).bouncesPerDomainPerDay;
  const domain = bounceDomain(address);
  if (limit <= 0 || !domain) return;
  const count = await claimCount(env.DB, BOUNCE_DOMAIN_SCOPE, domain, dayKey(now), limit);
  if (count === limit) alertDomainBouncing(env, domain, limit, dayKey(now));
}

/** Whether a new no-account endpoint for `address` is refused today, because its domain is bouncing. */
export async function domainBouncing(env: Env, address: string, now = Date.now()): Promise<boolean> {
  const limit = getLimits(env).bouncesPerDomainPerDay;
  const domain = bounceDomain(address);
  if (limit <= 0 || !domain) return false;
  const row = await env.DB.prepare("SELECT emails FROM usage_daily WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
    .bind(BOUNCE_DOMAIN_SCOPE, domain, dayKey(now))
    .first<{ emails: number }>();
  return (row?.emails ?? 0) >= limit;
}

/** The refusal, with a Retry-After to the next UTC midnight, when the count starts again. */
export function domainBouncingError(message: string, now: number): SubmitError {
  const error = new SubmitError(429, "domain_bouncing", message);
  error.retryAfter = Math.ceil((Math.floor(now / 86_400_000 + 1) * 86_400_000 - now) / 1000);
  return error;
}
