import { isLocale } from "@sendm8/shared/i18n";
import { getLimits } from "../config";
import { claimSystemEmail } from "../email/budget";
import { byokUsable, sendByokEmail, sendSystemEmail, type ByokSettings, type OutgoingEmail } from "../email/sender";
import { listSummaryEmail } from "../email/templates";
import { ulidFloor } from "../lib/ids";
import { languageUrl } from "../lib/language-link";
import { listSummariesUrl } from "../lib/unsubscribe-link";
import { withQueryBudget, type QueryBudget } from "../lib/query-budget";
import { dayKey } from "../lib/time";
import { urls } from "../lib/urls";
import { getDb } from "../db/client";
import { flagByokKey } from "./deliver";

/** usage_daily rows marking a list's summary as sent for the day, so a later run that day skips it. */
const SUMMARY_SCOPE = "list_summary";
const LISTS_PER_RUN = 50;
/** One owner's summary: the marker, the email budget (and giving the markers back if it's spent), their Resend key, the send's suppression check and the language link. */
const QUERIES_PER_OWNER = 7;

interface Row {
  id: string;
  name: string;
  userId: string | null;
  /** The account's address for a list in an account, the confirmed owner address otherwise. Never a subscriber's. */
  recipient: string;
  added: number;
  total: number;
  locale: string | null;
  resendKeyEnc: string | null;
  resendFrom: string | null;
  resendKeyError: string | null;
}

/**
 * Once a day, from the digest hour on, tells each list's owner how many people signed up in the 24 hours up
 * to that hour: counts only, never who, and nothing on a day with no sign-ups. It goes to the list's owner
 * (the account's verified address, or the confirmed owner address of a no-account list), never to anyone on
 * a list. Owners turn it off with the list's notifyMode "off": in the dashboard, or outside an account with
 * the summary's own "Stop these summaries" link (no List-Unsubscribe header: that's for confirmations). Runs hourly after the digest hour, so lists
 * the query budget or the email budget left out go later the same day; a marker per list and day stops a
 * second summary. Returns how many emails went.
 */
export async function sendListSummaries(outerEnv: Env, now = Date.now(), budget: QueryBudget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  const env = budget.env;
  const limits = getLimits(env);
  const date = new Date(now);
  if (date.getUTCHours() < limits.digestHourUtc || !budget.has(1 + QUERIES_PER_OWNER)) return 0;
  const day = dayKey(now);
  const end = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), limits.digestHourUtc);

  // Subscriber ids are ULIDs, so "signed up in the window" is a range on the primary key.
  const { results } = await env.DB.prepare(
    `SELECT f.id, f.name, f.user_id AS userId, coalesce(u.email, f.owner_email) AS recipient,
            count(*) AS added, f.subscriber_count AS total, json_extract(f.settings, '$.locale') AS locale,
            us.resend_key_enc AS resendKeyEnc, us.resend_from AS resendFrom, us.resend_key_error AS resendKeyError
     FROM subscribers s
     JOIN forms f ON f.id = s.list_id
     LEFT JOIN user u ON u.id = f.user_id
     LEFT JOIN user_settings us ON us.user_id = f.user_id
     WHERE s.id >= ?1 AND s.id < ?2
       AND f.kind = 'list' AND f.status = 'active'
       AND coalesce(json_extract(f.settings, '$.notifyMode'), 'digest') != 'off'
       AND (u.email_verified = 1
            OR (f.user_id IS NULL AND EXISTS (SELECT 1 FROM email_addresses a
                                              WHERE a.email = f.owner_email AND a.user_id IS NULL AND a.verified_at IS NOT NULL)))
       AND NOT EXISTS (SELECT 1 FROM usage_daily m WHERE m.scope = '${SUMMARY_SCOPE}' AND m.scope_id = f.id AND m.day = ?3)
     GROUP BY f.id
     ORDER BY f.id
     LIMIT ?4`,
  )
    .bind(ulidFloor(end - 86_400_000), ulidFloor(end), day, LISTS_PER_RUN)
    .all<Row>();

  const owners = new Map<string, Row[]>();
  for (const row of results) {
    const key = row.userId ?? `address:${row.recipient}`;
    owners.set(key, [...(owners.get(key) ?? []), row]);
  }

  let sent = 0;
  for (const lists of owners.values()) {
    if (!budget.has(QUERIES_PER_OWNER)) break;
    const first = lists[0]!;
    // Marked first, so an overlapping run can't send the same summary; only the lists this run marked go out.
    const marked = await markSent(env, day, lists.map((l) => l.id));
    const mine = lists.filter((l) => marked.has(l.id));
    if (mine.length === 0) continue;

    const message: OutgoingEmail = {
      to: [first.recipient],
      ...listSummaryEmail({
        lists: mine.map((l) => ({ name: l.name, added: l.added, total: l.total })),
        openUrl: first.userId ? urls.lists(env.APP_URL) : urls.signIn(env.APP_URL),
        signInEmail: first.userId ? undefined : first.recipient,
        locale: isLocale(first.locale) && !first.userId ? first.locale : undefined,
        languageUrl: first.userId ? undefined : await languageUrl(env, first.recipient),
        // Outside an account there's no dashboard setting, so the summary carries its own off switch. One owner
        // address holds one no-account list (forms_owner_email_kind_idx), so the link is for that list.
        stopUrl: first.userId ? undefined : await listSummariesUrl(env, first.id),
      }),
      idempotencyKey: `list-summary:${first.userId ?? first.recipient}:${day}`,
    };

    const settings: ByokSettings = first;
    let result = undefined;
    if (first.userId && byokUsable(settings)) {
      result = await sendByokEmail(env, settings, message);
      if (!result.ok && result.keyRejected) {
        await flagByokKey(getDb(env), first.userId, result.error);
        result = undefined;
      }
    }
    if (!result) {
      if (!(await claimSystemEmail(env.DB, limits, "digest", first.userId, now))) {
        // Today's shared email budget is spent: give the markers back so a later run can still send these.
        await unmark(env, day, [...marked]);
        break;
      }
      result = await sendSystemEmail(env, message);
    }
    if (result.ok) sent++;
  }
  return sent;
}

async function markSent(env: Env, day: string, listIds: string[]): Promise<Set<string>> {
  const values = listIds.map(() => "(?, ?, ?, 0, 1)").join(", ");
  const { results } = await env.DB.prepare(
    `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES ${values} ON CONFLICT (scope, scope_id, day) DO NOTHING RETURNING scope_id AS id`,
  )
    .bind(...listIds.flatMap((id) => [SUMMARY_SCOPE, id, day]))
    .all<{ id: string }>();
  return new Set(results.map((r) => r.id));
}

async function unmark(env: Env, day: string, listIds: string[]) {
  await env.DB.prepare(`DELETE FROM usage_daily WHERE scope = ?1 AND day = ?2 AND scope_id IN (${listIds.map((_, i) => `?${i + 3}`).join(", ")})`)
    .bind(SUMMARY_SCOPE, day, ...listIds)
    .run();
}
