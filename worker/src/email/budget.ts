import type { Limits } from "@sendm8/shared";
import { dayKey } from "../lib/time";

/**
 * The sendm8 system sender has a small shared daily budget (Resend free = 100/day).
 * - account: verification emails. May use the whole budget, so they're effectively reserved.
 * - instant: per-submission notifications. Capped per user, and can't eat into the reserve.
 * - digest: daily digests. Share the non-reserved pool but aren't counted per user.
 * BYOK sends never touch this budget.
 */
export type EmailKind = "account" | "instant" | "digest";

const SYSTEM_SCOPE = "system_email";
const USER_SCOPE = "user_email";
/** Confirmation emails per inbox per day, keyed by `inboxKey()`. */
const CONFIRM_INBOX_SCOPE = "confirm_inbox";
/** Sign-in code emails per inbox per day, keyed by `inboxKey()`. */
const SIGN_IN_CODE_INBOX_SCOPE = "sign_in_code_inbox";
/** Sign-in code emails across the instance per day (scope id "all"), so codes can't use up the system budget. */
const SIGN_IN_CODE_ALL_SCOPE = "sign_in_code_all";

/** Atomically increments a daily counter only if it's below `limit`. Returns whether it was claimed. */
export async function claimCounter(db: D1Database, scope: string, scopeId: string, day: string, limit: number): Promise<boolean> {
  return (await claimCount(db, scope, scopeId, day, limit)) !== null;
}

/**
 * claimCounter that also says where the count now stands: the new count, or null if it was already at
 * `limit`. Each count is handed to exactly one caller, so "the request that reached N" is a single request.
 */
export async function claimCount(db: D1Database, scope: string, scopeId: string, day: string, limit: number): Promise<number | null> {
  if (limit <= 0) return null;
  const row = await db
    .prepare(
      `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES (?1, ?2, ?3, 0, 1)
       ON CONFLICT (scope, scope_id, day) DO UPDATE SET emails = emails + 1 WHERE usage_daily.emails < ?4
       RETURNING emails`,
    )
    .bind(scope, scopeId, day, limit)
    .first<{ emails: number }>();
  return row?.emails ?? null;
}

/** Gives back one count claimed with claimCounter, when what it was claimed for didn't happen. */
export async function release(db: D1Database, scope: string, scopeId: string, day: string) {
  await db
    .prepare("UPDATE usage_daily SET emails = max(emails - 1, 0) WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
    .bind(scope, scopeId, day)
    .run();
}

export async function claimSystemEmail(db: D1Database, limits: Limits, kind: EmailKind, userId: string | null, now: number): Promise<boolean> {
  const day = dayKey(now);
  const globalLimit = kind === "account" ? limits.systemEmailsPerDay : limits.systemEmailsPerDay - limits.reservedAccountEmailsPerDay;
  if (!(await claimCounter(db, SYSTEM_SCOPE, "all", day, globalLimit))) return false;

  if (kind === "instant" && userId) {
    if (!(await claimCounter(db, USER_SCOPE, userId, day, limits.instantEmailsPerUserPerDay))) {
      await release(db, SYSTEM_SCOPE, "all", day);
      return false;
    }
  }
  return true;
}

/**
 * A confirmation-type email for a no-account form (the first confirmation, a daily re-send, the
 * reminder): one of the inbox's few a day across all its aliases, and an "account" email from the system
 * budget. Nothing is claimed unless all of it can be.
 */
export async function claimConfirmationEmail(db: D1Database, limits: Limits, inbox: string, now: number): Promise<boolean> {
  const day = dayKey(now);
  if (!(await claimCounter(db, CONFIRM_INBOX_SCOPE, inbox, day, limits.confirmationEmailsPerInboxPerDay))) return false;
  if (!(await claimSystemEmail(db, limits, "account", null, now))) {
    await release(db, CONFIRM_INBOX_SCOPE, inbox, day);
    return false;
  }
  return true;
}

/** The statement that gives back what claimConfirmationEmail claimed at `now`, for an email Resend refused. */
export function releaseConfirmationEmail(db: D1Database, inbox: string, now: number): D1PreparedStatement {
  return db
    .prepare("UPDATE usage_daily SET emails = max(emails - 1, 0) WHERE day = ?1 AND ((scope = ?2 AND scope_id = ?3) OR (scope = ?4 AND scope_id = 'all'))")
    .bind(dayKey(now), CONFIRM_INBOX_SCOPE, inbox, SYSTEM_SCOPE);
}

/**
 * A sign-in code email (or the note sent instead of one, to an address that belongs to an account): one of
 * the inbox's few a day across all its aliases, counted apart from its confirmation emails, one of the
 * instance's sign-in code emails for the day, and an "account" email from the system budget. Nothing is
 * claimed unless all of it can be. Says which ran out, for the operator's alert.
 */
export async function claimSignInCodeEmail(db: D1Database, limits: Limits, inbox: string, now: number): Promise<"ok" | "inbox" | "codes" | "system"> {
  const day = dayKey(now);
  if (!(await claimCounter(db, SIGN_IN_CODE_INBOX_SCOPE, inbox, day, limits.signInCodesPerInboxPerDay))) return "inbox";
  if (!(await claimCounter(db, SIGN_IN_CODE_ALL_SCOPE, "all", day, limits.signInCodeEmailsPerDay))) {
    await release(db, SIGN_IN_CODE_INBOX_SCOPE, inbox, day);
    return "codes";
  }
  if (!(await claimSystemEmail(db, limits, "account", null, now))) {
    await release(db, SIGN_IN_CODE_ALL_SCOPE, "all", day);
    await release(db, SIGN_IN_CODE_INBOX_SCOPE, inbox, day);
    return "system";
  }
  return "ok";
}

/**
 * Whether claimConfirmationEmail would succeed now, without claiming anything: "inbox" when the inbox has
 * had today's confirmation emails, "system" when the system budget is spent, or null when there's room.
 */
export async function confirmationEmailBlocked(db: D1Database, limits: Limits, inbox: string, now: number): Promise<"inbox" | "system" | null> {
  const { results } = await db
    .prepare("SELECT scope, emails FROM usage_daily WHERE day = ?1 AND ((scope = ?2 AND scope_id = ?3) OR (scope = ?4 AND scope_id = 'all'))")
    .bind(dayKey(now), CONFIRM_INBOX_SCOPE, inbox, SYSTEM_SCOPE)
    .all<{ scope: string; emails: number }>();
  const used = (scope: string) => results.find((r) => r.scope === scope)?.emails ?? 0;
  if (used(CONFIRM_INBOX_SCOPE) >= limits.confirmationEmailsPerInboxPerDay) return "inbox";
  if (used(SYSTEM_SCOPE) >= limits.systemEmailsPerDay) return "system";
  return null;
}

export async function instantEmailsUsedToday(db: D1Database, userId: string, now: number): Promise<number> {
  const row = await db
    .prepare("SELECT emails FROM usage_daily WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
    .bind(USER_SCOPE, userId, dayKey(now))
    .first<{ emails: number }>();
  return row?.emails ?? 0;
}
