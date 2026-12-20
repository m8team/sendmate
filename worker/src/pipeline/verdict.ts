import type { SubmissionMeta } from "@sendm8/shared";
import { sql } from "drizzle-orm";
import type { SubmissionRow } from "../db/client";
import { submissions } from "../db/schema";
import { captureError } from "../ops/errors";
import { DELIVERY_LEASE_MS, deliverSubmission } from "./deliver";

/**
 * Records that the owner moved a submission into or out of spam, in the same statement as the move. The
 * spam check reads it the next time that sender writes to this form (see senderHistory in ai-spam.ts).
 */
export const ownerVerdict = (verdict: NonNullable<SubmissionMeta["ownerVerdict"]>) => sql<SubmissionMeta>`json_set(${submissions.meta}, '$.ownerVerdict', ${verdict})`;

/**
 * What the owner moving one submission to the inbox ("ok") or to spam writes, wherever they do it (the
 * dashboard, or a link in an email): the status, their verdict, and, for a message rescued from spam that
 * never went out, the retry marker that queues its delivery in the same write, in case the delivery that
 * follows (deliverRescued) is cut off. A held submission isn't the owner's to move: callers refuse it first.
 */
export function ownerMove(row: Pick<SubmissionRow, "status" | "deliveries">, status: "ok" | "spam", now = Date.now()) {
  const rescued = status === "ok" && row.status !== "ok" && row.deliveries.length === 0;
  return {
    rescued,
    set: { status, meta: ownerVerdict(status === "spam" ? "spam" : "not_spam"), ...(rescued && { retryAt: now + DELIVERY_LEASE_MS }) },
  };
}

/** Rescued from spam: deliver it now, as it would have been. */
export function deliverRescued(env: Env, ctx: Pick<ExecutionContext, "waitUntil">, submissionId: string) {
  ctx.waitUntil(deliverSubmission(env, submissionId).catch((error) => captureError(env, error, { where: "rescue delivery", submissionId })));
}
