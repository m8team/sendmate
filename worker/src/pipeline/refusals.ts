import type { AdminRefusedDto } from "@sendm8/shared";
import { claimCount } from "../email/budget";
import { dayKey } from "../lib/time";
import { fromScript } from "./zero-signup";

/**
 * Daily counts of refused submissions, by error code and by browser or script, so setup mistakes
 * (`origin_not_allowed`, `invalid_fields`, `disposable_endpoint`…) show up in the admin console. Stored in
 * `usage_daily` as scope `refused`, scope_id `<code>:<browser|script>`, counted in the `emails` column as
 * claimCount counts.
 *
 * An attacker mustn't be able to turn a flood into D1 writes, so:
 * - only requests that got past the per-IP and per-form rate limiters are counted (the submit route's job);
 * - codes a flood produces, and that other counters already track, aren't counted at all;
 * - each count stops at REFUSED_DAILY_CAP a day. Codes are fixed strings in the source, so at most
 *   (codes × 2 × cap) rows are written a day: about 4,800 with today's 24 counted codes, under 5% of the
 *   free plan's 100,000;
 * - once a count is full, this isolate stops asking D1 about it until the next day.
 */
export const REFUSED_SCOPE = "refused";
export const REFUSED_DAILY_CAP = 100;

/**
 * Floods, and limits whose own counters already record them. `domain_bouncing` is counted: its counter
 * records the bounces, not the requests it turned away, and those are what the Refused page should show.
 */
const UNCOUNTED = new Set(["rate_limited", "tor_not_allowed", "blocked", "site_blocked", "too_many_new_forms", "new_forms_paused", "new_endpoints_paused"]);

/** `<day>|<code>:<kind>` keys this isolate has seen reach the cap. */
const full = new Set<string>();

export type RefusalKind = "browser" | "script";

/** Browser or script, as the confirmation email decides it: a browser's user agent and a page address. */
export function refusalKind(headers: Headers): RefusalKind {
  const referrer = headers.get("referer") ?? headers.get("origin");
  return fromScript({ referrer, userAgent: headers.get("user-agent") }) ? "script" : "browser";
}

/** Counts one refusal. Run it with waitUntil, off the response path; it never throws. */
export async function countRefusal(env: Pick<Env, "DB">, code: string, kind: RefusalKind, now = Date.now()): Promise<void> {
  if (UNCOUNTED.has(code)) return;
  const day = dayKey(now);
  const key = `${code}:${kind}`;
  if (full.has(`${day}|${key}`)) return;
  try {
    const count = await claimCount(env.DB, REFUSED_SCOPE, key, day, REFUSED_DAILY_CAP);
    if (count === null || count >= REFUSED_DAILY_CAP) {
      // Only today's keys matter; drop the rest rather than let the set grow.
      for (const seen of full) if (!seen.startsWith(`${day}|`)) full.delete(seen);
      full.add(`${day}|${key}`);
    }
  } catch {
    // A count is worth less than the request: never let it fail anything.
  }
}

/** The last `days` days of counts, for the admin console. One query, at most (codes × 2 × days) rows. */
export async function refusedCounts(env: Pick<Env, "DB">, now = Date.now(), days = 14): Promise<AdminRefusedDto> {
  const dayList = Array.from({ length: days }, (_, i) => dayKey(now - (days - 1 - i) * 86_400_000));
  const { results } = await env.DB.prepare("SELECT scope_id AS key, day, emails AS n FROM usage_daily WHERE scope = ?1 AND day >= ?2")
    .bind(REFUSED_SCOPE, dayList[0])
    .all<{ key: string; day: string; n: number }>();
  const rows = new Map<string, AdminRefusedDto["rows"][number]>();
  for (const { key, day, n } of results) {
    const at = dayList.indexOf(day);
    const split = key.lastIndexOf(":");
    if (at < 0 || split < 0) continue;
    const kind = key.slice(split + 1) === "browser" ? "browser" : "script";
    const row = rows.get(key) ?? { code: key.slice(0, split), kind, counts: dayList.map(() => 0), total: 0 };
    row.counts[at] = n;
    row.total += n;
    rows.set(key, row);
  }
  return {
    days: dayList,
    cap: REFUSED_DAILY_CAP,
    rows: [...rows.values()].sort((a, b) => b.total - a.total || a.code.localeCompare(b.code) || a.kind.localeCompare(b.kind)),
  };
}
