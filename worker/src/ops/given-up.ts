import { ADMIN_PAGES } from "@sendm8/shared";
import { claimCounter } from "../email/budget";
import { dayKey } from "../lib/time";
import { notifyOps, type AlertEnv } from "./alerts";
import { captureError } from "./errors";

/**
 * Notifications sendm8 stopped trying to email: the message is stored, but its owner was never told, and
 * nothing else says so. Counted per reason and day as they happen, in usage_daily (scope GIVEN_UP_SCOPE, scope
 * id the reason, the count in `emails`), and reported by the hourly job as one alert for all of them.
 *
 * Only what the operator can fix is counted: emails through sendm8's own sender, and sendm8's own errors. Not
 * an owner's broken webhook, chat channel or Resend key, nor an address that bounced (it had an alert of its own).
 */
export const GIVEN_UP_SCOPE = "given_up";
/** The day's totals that alert: the first one, then each time it's grown tenfold. */
const MILESTONES = [1_000, 100, 10, 1];
/** The hourly check's read, and a claim for each of today and yesterday. */
export const QUERIES_PER_GIVEN_UP_CHECK = 3;

/**
 * Why a delivery was given up, short and safe to post (never Resend's own message, which can hold an address),
 * or null when it isn't the operator's to fix. `ownSender` is whether it was an email through sendm8's sender.
 */
export function givenUpReason(error: string | undefined, ownSender: boolean): string | null {
  if (!error) return null;
  if (error.startsWith("internal:")) return "Error in sendm8";
  if (!ownSender || error.startsWith("suppressed:")) return null;
  if (error.startsWith("network:")) return "No answer from Resend";
  // `429 rate_limit_exceeded: …` (email/resend.ts). Anything else is an address that's gone or unconfirmed.
  const refusal = error.match(/^\d{3} \w{1,40}(?=:)/)?.[0];
  return refusal ? `Resend: ${refusal}` : null;
}

/** Adds to today's counts, in one query. Never throws: what it counts is already settled. */
export async function countGivenUp(env: AlertEnv, reasons: string[], now: number): Promise<void> {
  if (reasons.length === 0) return;
  try {
    await env.DB.prepare(
      `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails)
       SELECT ?1, value, ?2, 0, count(*) FROM json_each(?3) WHERE true GROUP BY value
       ON CONFLICT (scope, scope_id, day) DO UPDATE SET emails = emails + excluded.emails`,
    )
      .bind(GIVEN_UP_SCOPE, dayKey(now), JSON.stringify(reasons))
      .run();
  } catch (error) {
    await captureError(env, error, { where: "counting given-up notifications" });
  }
}

/**
 * Hourly: one alert for a day's first notification given up on, then at 10, 100 and 1,000, so an outage that
 * loses hundreds is four alerts at most. Yesterday is read too, for what came after its last run.
 */
export async function alertGivenUp(env: AlertEnv, now = Date.now()): Promise<number> {
  if (!env.ALERT_WEBHOOK_URL) return 0;
  const { results } = await env.DB.prepare("SELECT day, scope_id AS reason, emails AS n FROM usage_daily WHERE scope = ?1 AND day >= ?2 ORDER BY emails DESC")
    .bind(GIVEN_UP_SCOPE, dayKey(now - 86_400_000))
    .all<{ day: string; reason: string; n: number }>();

  let sent = 0;
  for (const day of [...new Set(results.map((r) => r.day))].sort()) {
    const rows = results.filter((r) => r.day === day);
    const total = rows.reduce((sum, r) => sum + r.n, 0);
    const milestone = MILESTONES.find((m) => total >= m);
    if (!milestone || !(await claimCounter(env.DB, "alert", `${GIVEN_UP_SCOPE}:${milestone}`, day, 1))) continue;
    const posted = await notifyOps(
      env,
      {
        kind: "notifications_given_up",
        title: `${total.toLocaleString("en-GB")} ${total === 1 ? "notification" : "notifications"} given up on, ${day}`,
        description:
          "sendm8 stopped trying to email form owners about these messages, and the owners haven't been told. The messages are still stored. The next alert for this day comes when the count reaches ten times more (10, 100, 1,000).",
        fields: rows.map((r) => ({ name: r.reason, value: r.n.toLocaleString("en-GB") })),
        path: ADMIN_PAGES.live,
      },
      now,
    );
    if (posted) sent++;
  }
  return sent;
}
