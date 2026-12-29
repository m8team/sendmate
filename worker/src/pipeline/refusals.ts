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
 *   (codes × 2 × cap) rows are written a day: about 5,000 with today's 25 counted codes, 5% of the
 *   free plan's 100,000;
 * - once a count is full, this isolate stops asking D1 about it until the next day.
 */
export const REFUSED_SCOPE = "refused";
export const REFUSED_DAILY_CAP = 100;

/** The same refusals per form (countFormRefusal). Two writes each, so at most 6,000 a day however many forms are hit. */
export const REFUSED_FORM_SCOPE = "refused_form";
/** One form's count for one code and kind stops here each day. */
export const REFUSED_FORM_DAILY_CAP = 500;
/** All forms together. Counted under its own scope, so it's never read as a form. */
export const REFUSED_FORMS_TOTAL_SCOPE = "refused_forms_total";
export const REFUSED_FORMS_DAILY_CAP = 3000;
/** Rows the admin console lists. */
const REFUSED_FORMS_SHOWN = 50;

/**
 * Floods, and limits whose own counters already record them. `domain_bouncing` is counted: its counter
 * records the bounces, not the requests it turned away, and those are what the Refused page should show.
 * `domain_forms_paused` is counted for the same reason.
 */
const UNCOUNTED = new Set(["rate_limited", "tor_not_allowed", "blocked", "site_blocked", "too_many_new_forms", "new_forms_paused", "new_endpoints_paused"]);

/** Counts this isolate has seen reach their cap, each key starting `<day>|`. */
const full = new Set<string>();

function markFull(key: string, day: string) {
  // Only today's keys matter; drop the rest rather than let the set grow.
  for (const seen of full) if (!seen.startsWith(`${day}|`)) full.delete(seen);
  full.add(key);
}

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
    if (count === null || count >= REFUSED_DAILY_CAP) markFull(`${day}|${key}`, day);
  } catch {
    // A count is worth less than the request: never let it fail anything.
  }
}

/**
 * Counts one refusal against the form it was sent to, so the admin console can say whose messages are being
 * lost: `usage_daily` scope `refused_form`, scope_id `<form id>:<code>:<browser|script>`. `endpoint` is what
 * was posted to, a form ID or an email endpoint, since a refusal such as `field_too_large` comes before the
 * form is looked up. Only a form that exists gets a row, so made-up endpoints can't fill the table.
 * Run it with waitUntil, off the response path; it never throws.
 */
export async function countFormRefusal(env: Pick<Env, "DB">, endpoint: string, code: string, kind: RefusalKind, now = Date.now()): Promise<void> {
  // `form_not_found` has no form to count against.
  if (UNCOUNTED.has(code) || code === "form_not_found") return;
  const day = dayKey(now);
  const key = `${day}|form|${endpoint}|${code}:${kind}`;
  const allKey = `${day}|forms`;
  if (full.has(key) || full.has(allKey)) return;
  try {
    const match = endpoint.includes("@") ? "owner_email = ?1" : "id = ?1";
    const row = await env.DB.prepare(
      `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails)
       SELECT ?2, id || ?3, ?4, 0, 1 FROM forms WHERE ${match} AND kind = 'form'
       ON CONFLICT (scope, scope_id, day) DO UPDATE SET emails = emails + 1 WHERE usage_daily.emails < ?5
       RETURNING emails`,
    )
      .bind(endpoint, REFUSED_FORM_SCOPE, `:${code}:${kind}`, day, REFUSED_FORM_DAILY_CAP)
      .first<{ emails: number }>();
    if (!row) return;
    if (row.emails >= REFUSED_FORM_DAILY_CAP) markFull(key, day);
    // Counted after the row, so only refusals that wrote something use up the shared allowance.
    const all = await claimCount(env.DB, REFUSED_FORMS_TOTAL_SCOPE, "all", day, REFUSED_FORMS_DAILY_CAP);
    if (all === null || all >= REFUSED_FORMS_DAILY_CAP) markFull(allKey, day);
  } catch {
    // As above: never let a count fail anything.
  }
}

/** The forms with the most refusals in the last `days` days, a row per code and kind. Deleted forms are left out. */
async function refusedForms(env: Pick<Env, "DB">, dayList: string[]): Promise<AdminRefusedDto["forms"]> {
  const { results } = await env.DB.prepare(
    `SELECT f.id AS formId, f.name AS name, coalesce(u.email, f.owner_email) AS owner, f.user_id IS NOT NULL AS hasAccount,
            substr(r.scope_id, length(f.id) + 2) AS key, sum(r.emails) AS total,
            sum(CASE WHEN r.day = ?3 THEN r.emails ELSE 0 END) AS today, max(r.day) AS lastDay
     FROM usage_daily r
     JOIN forms f ON f.id = substr(r.scope_id, 1, instr(r.scope_id, ':') - 1)
     LEFT JOIN user u ON u.id = f.user_id
     WHERE r.scope = ?1 AND r.day >= ?2
     GROUP BY r.scope_id ORDER BY total DESC, r.scope_id LIMIT ${REFUSED_FORMS_SHOWN}`,
  )
    .bind(REFUSED_FORM_SCOPE, dayList[0], dayList.at(-1))
    .all<{ formId: string; name: string; owner: string | null; hasAccount: number; key: string; total: number; today: number; lastDay: string }>();
  return results.map(({ key, hasAccount, ...row }) => {
    const split = key.lastIndexOf(":");
    return { ...row, hasAccount: hasAccount === 1, code: key.slice(0, split), kind: key.slice(split + 1) === "browser" ? "browser" : "script" };
  });
}

/** The last `days` days of counts, for the admin console: at most (codes × 2 × days) rows, then the busiest forms. */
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
    formCap: REFUSED_FORM_DAILY_CAP,
    forms: await refusedForms(env, dayList),
    rows: [...rows.values()].sort((a, b) => b.total - a.total || a.code.localeCompare(b.code) || a.kind.localeCompare(b.kind)),
  };
}
