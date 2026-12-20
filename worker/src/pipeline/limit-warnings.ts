import { isLocale } from "@sendm8/shared/i18n";
import { languageUrl } from "../lib/language-link";
import { getLimits } from "../config";
import { claimCounter, claimSystemEmail } from "../email/budget";
import { sendSystemEmail } from "../email/sender";
import { accountLimitWarningEmail, limitWarningEmail, storageWarningEmail } from "../email/templates";
import { parseHttpUrl } from "../lib/http";
import { monthStartKey } from "../lib/time";
import { urls } from "../lib/urls";
import { withQueryBudget, type QueryBudget } from "../lib/query-budget";
import { alertFormNearLimit } from "../ops/events";

const SCOPE = "limit_warning";
const WARN_AT = 0.8;
const PER_RUN = 5;
const QUERIES_PER_WARNING = 5;

interface Row {
  id: string;
  ownerEmail: string;
  used: number;
  referrer: string | null;
  locale: string | null;
}

/**
 * Emails the owner of a no-account form when it passes 80% of the monthly cap, and again when it hits
 * it. A real campaign (a raffle form: 99 entries in two days) reached the cap before its owner had
 * signed in, so people would have been turned away with no warning. At most two emails per form per
 * month, only for confirmed forms, inside the system-email budget, and you get a Discord alert to
 * follow up personally.
 */
export async function sendLimitWarnings(outerEnv: Env, now = Date.now(), budget: QueryBudget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_WARNING)) return 0;
  const env = budget.env;
  const limits = getLimits(env);
  const cap = limits.submissionsPerUnclaimedFormPerMonth;
  const month = monthStartKey(now);

  const { results } = await env.DB.prepare(
    `SELECT f.id, f.owner_email AS ownerEmail, sum(u.submissions) AS used, json_extract(f.settings, '$.locale') AS locale,
            (SELECT json_extract(s.meta, '$.referrer') FROM submissions s WHERE s.form_id = f.id AND json_extract(s.meta, '$.referrer') IS NOT NULL
              ORDER BY s.id DESC LIMIT 1) AS referrer
     FROM forms f
     JOIN usage_daily u ON u.scope = 'form' AND u.scope_id = f.id AND u.day >= ?1
     WHERE f.user_id IS NULL AND f.status = 'active' AND f.owner_email IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = lower(f.owner_email))
     GROUP BY f.id
     HAVING sum(u.submissions) >= ?2
     ORDER BY sum(u.submissions) DESC
     LIMIT 25`,
  )
    .bind(month, Math.ceil(cap * WARN_AT))
    .all<Row>();

  let sent = 0;
  for (const row of results) {
    if (sent >= PER_RUN || !budget.has(QUERIES_PER_WARNING)) break;
    const level = row.used >= cap ? 100 : 80;
    // One row per form, level and month. Checked first, recorded after a successful send.
    const done = await env.DB.prepare("SELECT 1 FROM usage_daily WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
      .bind(SCOPE, `${row.id}:${level}`, month)
      .first();
    if (done) continue;
    // Lowest priority, like the spam summary: when the shared budget is spent, try next hour.
    if (!(await claimSystemEmail(env.DB, limits, "digest", null, now))) break;

    const site = parseHttpUrl(row.referrer)?.hostname ?? null;
    const result = await sendSystemEmail(env, {
      to: [row.ownerEmail],
      ...limitWarningEmail({
        email: row.ownerEmail,
        site,
        used: row.used,
        limit: cap,
        level,
        accountLimit: limits.submissionsPerFormPerMonth,
        instantPerDay: limits.instantEmailsPerUserPerDay,
        digestHourUtc: limits.digestHourUtc,
        signInUrl: urls.signIn(env.APP_URL),
        locale: isLocale(row.locale) ? row.locale : undefined,
        languageUrl: await languageUrl(env, row.ownerEmail),
      }),
      idempotencyKey: `limit-warning:${row.id}:${level}:${month}`,
    });
    if (!result.ok) continue;
    await claimCounter(env.DB, SCOPE, `${row.id}:${level}`, month, 1);
    alertFormNearLimit(env, { id: row.id, ownerEmail: row.ownerEmail }, { used: row.used, limit: cap, level, site });
    sent++;
  }
  return sent;
}

/**
 * The new warnings below go at most once a month to an owner address, whatever is filling up: one email
 * whichever form, or how many, crossed the line. A flood of spam can push a form toward its cap, so the
 * count of warnings is bounded by owners, not by forms or posts, and each one comes out of the same system
 * email budget as the spam summary (and waits for the next hour when it's spent).
 */
const ACCOUNT_SCOPE = "limit_warning_account";
const STORAGE_SCOPE = "storage_warning";
/** The email budget claim (and a release if it fails half way), and the "sent" marker. */
const QUERIES_PER_OWNER_WARNING = 3;

interface AccountRow {
  id: string;
  name: string;
  email: string;
  used: number;
  locale: string | null;
}

/**
 * Emails an account when one of its forms passes 80% of the monthly cap for forms in an account. At the
 * cap new submissions are turned away, so the owner hears about it while there's time to act: check for a
 * bot filling the form in, or move a real campaign elsewhere. At most once a month per account address.
 */
export async function sendAccountLimitWarnings(outerEnv: Env, now = Date.now(), budget: QueryBudget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_OWNER_WARNING)) return 0;
  const env = budget.env;
  const limits = getLimits(env);
  const cap = limits.submissionsPerFormPerMonth;
  const month = monthStartKey(now);

  const { results } = await env.DB.prepare(
    `SELECT f.id, f.name, lower(u.email) AS email, sum(d.submissions) AS used, us.locale
     FROM forms f
     JOIN user u ON u.id = f.user_id
     LEFT JOIN user_settings us ON us.user_id = f.user_id
     JOIN usage_daily d ON d.scope = 'form' AND d.scope_id = f.id AND d.day >= ?1
     WHERE f.status = 'active'
       AND NOT EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = lower(u.email))
       AND NOT EXISTS (SELECT 1 FROM usage_daily w WHERE w.scope = ?3 AND w.scope_id = lower(u.email) AND w.day = ?1)
     GROUP BY f.id
     HAVING sum(d.submissions) >= ?2
     ORDER BY sum(d.submissions) DESC
     LIMIT 25`,
  )
    .bind(month, Math.ceil(cap * WARN_AT), ACCOUNT_SCOPE)
    .all<AccountRow>();

  const byOwner = new Map<string, AccountRow[]>();
  for (const row of results) byOwner.set(row.email, [...(byOwner.get(row.email) ?? []), row]);

  let sent = 0;
  for (const [email, rows] of byOwner) {
    if (sent >= PER_RUN || !budget.has(QUERIES_PER_OWNER_WARNING)) break;
    if (!(await claimSystemEmail(env.DB, limits, "digest", null, now))) break;
    const result = await sendSystemEmail(env, {
      to: [email],
      ...accountLimitWarningEmail({
        forms: rows.map((r) => ({ name: r.name, used: r.used })),
        limit: cap,
        spamUrl: urls.spamFolder(env.APP_URL, rows[0]!.id),
        locale: isLocale(rows[0]!.locale) ? rows[0]!.locale : undefined,
      }),
      idempotencyKey: `limit-warning-account:${email}:${month}`,
    });
    if (!result.ok) continue;
    await claimCounter(env.DB, ACCOUNT_SCOPE, email, month, 1);
    sent++;
  }
  return sent;
}

interface StorageRow {
  scope: "user" | "form";
  bytes: number;
  email: string;
  locale: string | null;
}

/**
 * Emails the owner when their file storage passes 80% of its cap: an account's, or a no-account form's
 * (files/storage.ts). Past the cap messages still arrive but their files are dropped. Storage doesn't
 * reset, so this repeats at most once a month while it stays over the line.
 */
export async function sendStorageWarnings(outerEnv: Env, now = Date.now(), budget: QueryBudget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_OWNER_WARNING)) return 0;
  const env = budget.env;
  const limits = getLimits(env);
  const month = monthStartKey(now);

  // A no-account form's own counter only matters while it has no account; once claimed, new files count toward the account.
  const { results } = await env.DB.prepare(
    `SELECT s.scope, s.bytes, lower(coalesce(u.email, f.owner_email)) AS email,
            CASE WHEN s.scope = 'user' THEN us.locale ELSE json_extract(f.settings, '$.locale') END AS locale
     FROM storage_usage s
     LEFT JOIN user u ON s.scope = 'user' AND u.id = s.scope_id
     LEFT JOIN user_settings us ON s.scope = 'user' AND us.user_id = s.scope_id
     LEFT JOIN forms f ON s.scope = 'form' AND f.id = s.scope_id AND f.user_id IS NULL AND f.status = 'active'
     WHERE ((s.scope = 'user' AND s.bytes >= ?1) OR (s.scope = 'form' AND s.bytes >= ?2))
       AND coalesce(u.email, f.owner_email) IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = lower(coalesce(u.email, f.owner_email)))
       AND NOT EXISTS (SELECT 1 FROM usage_daily w WHERE w.scope = ?3 AND w.scope_id = lower(coalesce(u.email, f.owner_email)) AND w.day = ?4)
     ORDER BY s.bytes DESC
     LIMIT 25`,
  )
    .bind(Math.ceil(limits.storagePerUserBytes * WARN_AT), Math.ceil(limits.storagePerUnclaimedFormBytes * WARN_AT), STORAGE_SCOPE, month)
    .all<StorageRow>();

  let sent = 0;
  const warned = new Set<string>();
  for (const row of results) {
    if (sent >= PER_RUN || !budget.has(QUERIES_PER_OWNER_WARNING)) break;
    if (warned.has(row.email)) continue;
    if (!(await claimSystemEmail(env.DB, limits, "digest", null, now))) break;
    const account = row.scope === "user";
    const result = await sendSystemEmail(env, {
      to: [row.email],
      ...storageWarningEmail({
        email: row.email,
        account,
        used: row.bytes,
        limit: account ? limits.storagePerUserBytes : limits.storagePerUnclaimedFormBytes,
        accountLimit: limits.storagePerUserBytes,
        url: account ? urls.dashboard(env.APP_URL) : urls.signIn(env.APP_URL),
        locale: isLocale(row.locale) ? row.locale : undefined,
        languageUrl: account ? undefined : await languageUrl(env, row.email),
      }),
      idempotencyKey: `storage-warning:${row.email}:${month}`,
    });
    if (!result.ok) continue;
    await claimCounter(env.DB, STORAGE_SCOPE, row.email, month, 1);
    warned.add(row.email);
    sent++;
  }
  return sent;
}
