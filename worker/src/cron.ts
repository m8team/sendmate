import { and, asc, eq, inArray, lt, lte, ne, sql } from "drizzle-orm";
import type { SubmissionStatus } from "@sendm8/shared";
import { getLimits } from "./config";
import { getDb } from "./db/client";
import { forms, submissions, usageDaily, verification } from "./db/schema";
import { deleteSubmissionFiles } from "./files/storage";
import { ulidFloor } from "./lib/ids";
import { withQueryBudget, type QueryBudget } from "./lib/query-budget";
import { dayKey } from "./lib/time";
import { checkUsage } from "./lib/usage";
import { AI_CHECK_QUERIES } from "./pipeline/ai-spam";
import { DELIVERY_LEASE_MS, deliverSubmission } from "./pipeline/deliver";
import { QUERIES_PER_DELIVERY } from "./pipeline/deliver-many";
import { captureError, purgeOldErrors } from "./ops/errors";
import { alertReportsWaiting } from "./ops/events";
import { alertGivenUp, QUERIES_PER_GIVEN_UP_CHECK } from "./ops/given-up";
import { sendDueDigests } from "./pipeline/digest";
import { sendListSummaries } from "./pipeline/list-summary";
import { sendSpamSummaries } from "./pipeline/spam-summary";
import { sendAccountLimitWarnings, sendLimitWarnings, sendStorageWarnings } from "./pipeline/limit-warnings";
import { deleteExpiredPendingForms, REMIND_WITHIN_MS, sendConfirmationReminders, sendMissedConfirmations, SWEEP_RECENT_MS, SWEEP_WIDE_MINUTE } from "./pipeline/zero-signup";

export const RETRY_CRON = "* * * * *";
export const HOURLY_CRON = "0 * * * *";

const RETRY_BATCH = 10;
const CLEANUP_HOUR_UTC = 3;
/** Morning in Europe, when whoever runs the instance is likely to see it. */
const REPORTS_REMINDER_HOUR_UTC = 8;
/** The reminder's read, plus its alert's dedupe and daily-cap counters. */
const QUERIES_PER_REPORTS_REMINDER = 3;
const USAGE_RETENTION_DAYS = 100;
/** Rows purged per statement; small enough that releasing their files stays within the query budget. */
const PURGE_BATCH = 200;

const budgetFor = (env: Env) => withQueryBudget(env, getLimits(env).queriesPerInvocation);

/**
 * Runs one step of a scheduled job. A failure is recorded and the steps after it still run: when the usage
 * check threw on 24 Dec 2026, that hour's digests and everything else in the run were skipped with it.
 * The error is kept in `failures` too, for the run to end as failed.
 */
async function step(env: Env, context: { step: string; cron?: string }, failures: unknown[], run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    await captureError(env, error, { where: "scheduled job", ...context });
    failures.push(error);
  }
}

export async function retryDueDeliveries(env: Env, now: number, budget: QueryBudget = budgetFor(env)) {
  const db = getDb(budget.env);
  // Found and leased to this run in one statement, so a run that overlaps it can't deliver them too.
  const due = db.select({ id: submissions.id }).from(submissions).where(lte(submissions.retryAt, now)).orderBy(asc(submissions.retryAt)).limit(RETRY_BATCH);
  const claimed = await db
    .update(submissions)
    .set({ retryAt: now + DELIVERY_LEASE_MS })
    .where(inArray(submissions.id, due))
    .returning({ id: submissions.id });

  let delivered = 0;
  for (const { id } of claimed) {
    // Stop before the invocation's query cap. Room for an AI check too, for a message whose first
    // dispatch never got to it.
    if (!budget.has(QUERIES_PER_DELIVERY + AI_CHECK_QUERIES)) break;
    await deliverSubmission(budget.env, id, now, { screen: true });
    delivered++;
  }
  // What didn't fit is due again at the next run. The budget's safety margin leaves room for this.
  const rest = claimed.slice(delivered).map((row) => row.id);
  if (rest.length) await db.update(submissions).set({ retryAt: now }).where(inArray(submissions.id, rest));
  return delivered;
}

export async function cleanup(env: Env, now: number, budget: QueryBudget = budgetFor(env), failures: unknown[] = []) {
  const db = getDb(budget.env);
  const limits = getLimits(env);

  const purge = async (condition: ReturnType<typeof and>) => {
    // One delete, then file deletes and storage releases (one global plus one per owner).
    if (!budget.has(4)) return;
    const stale = db.select({ id: submissions.id }).from(submissions).where(condition).limit(PURGE_BATCH);
    const deleted = await db.delete(submissions).where(inArray(submissions.id, stale)).returning({ meta: submissions.meta });
    await deleteSubmissionFiles(budget.env, deleted);
  };

  const byStatusBefore = (status: SubmissionStatus, before: number) => and(eq(submissions.status, status), lt(submissions.createdAt, before));
  // Once a day, so one part failing mustn't put the others off until tomorrow.
  const part = (name: string, work: () => Promise<unknown>) => step(budget.env, { step: `cleanup: ${name}` }, failures, work);
  await part("spam", () => purge(byStatusBefore("spam", now - limits.spamRetentionDays * 86_400_000)));
  // Challenges nobody completed within a day are almost certainly bots.
  await part("challenges", () => purge(byStatusBefore("pending_challenge", now - 86_400_000)));

  if (limits.submissionRetentionDays > 0) {
    // ULIDs sort by time, so an id range uses the primary key instead of scanning created_at.
    const cutoff = ulidFloor(now - limits.submissionRetentionDays * 86_400_000);
    await part("old submissions", () => purge(and(lt(submissions.id, cutoff), ne(submissions.status, "pending_challenge"))));
    // The request a test post opened an endpoint with stands in for a first message, so it goes when that would.
    if (budget.has(1)) {
      await part("openers", () =>
        db
          .update(forms)
          .set({ settings: sql`json_remove(${forms.settings}, '$.opener')` })
          .where(and(lt(forms.createdAt, now - limits.submissionRetentionDays * 86_400_000), sql`json_extract(${forms.settings}, '$.opener') IS NOT NULL`))
          .run(),
      );
    }
  }

  if (budget.has(1)) await part("usage", () => db.delete(usageDaily).where(lt(usageDaily.day, dayKey(now - USAGE_RETENTION_DAYS * 86_400_000))).run());
  // Sign-in codes and their decoys that have run out (Better Auth also clears these now and then as codes are used).
  if (budget.has(1)) await part("sign-in codes", () => db.delete(verification).where(lt(verification.expiresAt, new Date(now))).run());
  if (budget.has(1)) await part("errors", () => purgeOldErrors(budget.env, now));
  // No-account forms whose owner never confirmed, with the messages that waited for them.
  await part("unconfirmed forms", () => deleteExpiredPendingForms(env, now, budget));
}

/** Runs every step that's due, and returns what failed: already recorded, so only for marking the run. */
export async function handleScheduled(controller: ScheduledController, env: Env) {
  const now = controller.scheduledTime;
  const budget = budgetFor(env);
  const hour = new Date(now).getUTCHours();
  const failures: unknown[] = [];
  // Recording a failure spends queries of the run's budget too, so the steps after it know what's left.
  const run = (name: string, work: () => Promise<unknown>) => step(budget.env, { step: name, cron: controller.cron }, failures, work);
  if (controller.cron === RETRY_CRON) {
    await run("delivery retries", () => retryDueDeliveries(env, now, budget));
    // Then a first confirmation that a request stopped before sending: from the last hour, and once an hour
    // from the whole month, which is also when one the email budget held back gets its next try.
    const lookBack = new Date(now).getUTCMinutes() === SWEEP_WIDE_MINUTE ? REMIND_WITHIN_MS : SWEEP_RECENT_MS;
    await run("missed confirmations", () => sendMissedConfirmations(env, now, lookBack, budget));
  } else if (controller.cron === HOURLY_CRON) {
    // Usage first: it's cheap and it's what warns you before limits bite.
    await run("usage check", () => checkUsage(budget.env, now));
    if (budget.has(QUERIES_PER_GIVEN_UP_CHECK)) await run("given-up notifications", () => alertGivenUp(budget.env, now));
    await run("digests", () => sendDueDigests(env, now, budget));
    // Each list owner's count of the day's sign-ups, from the digest hour on. Never to anyone on a list.
    await run("list summaries", () => sendListSummaries(env, now, budget));
    if (hour === CLEANUP_HOUR_UTC) await run("cleanup", () => cleanup(env, now, budget, failures));
    if (hour === REPORTS_REMINDER_HOUR_UTC && budget.has(QUERIES_PER_REPORTS_REMINDER)) await run("reports reminder", () => alertReportsWaiting(budget.env, now));
    // Last: it's the least urgent, and whatever doesn't fit waits for the next hour.
    await run("spam summaries", () => sendSpamSummaries(env, now, budget));
    // A nudge for email endpoints whose one confirmation went unanswered while messages wait.
    await run("confirmation reminders", () => sendConfirmationReminders(env, now, budget));
    // And a warning to no-account forms nearing their monthly cap, so campaigns aren't cut off unannounced.
    await run("limit warnings", () => sendLimitWarnings(env, now, budget));
    // Then accounts nearing their forms' monthly cap, and anyone whose file storage is filling up.
    await run("account limit warnings", () => sendAccountLimitWarnings(env, now, budget));
    await run("storage warnings", () => sendStorageWarnings(env, now, budget));
  }
  return failures;
}
