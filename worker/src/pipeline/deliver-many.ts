import { inArray } from "drizzle-orm";
import { getLimits } from "../config";
import { getDb } from "../db/client";
import { inList } from "../db/in-list";
import { submissions } from "../db/schema";
import { withQueryBudget } from "../lib/query-budget";
import { DELIVERY_LEASE_MS, deliverSubmission } from "./deliver";

/** Rough worst case for one delivery: lookup, channel/address/settings batch, budget claims, final update. */
export const QUERIES_PER_DELIVERY = 12;

/**
 * Delivers several submissions from one invocation without breaking D1's per-invocation query cap.
 * Everything is queued for the retry cron first (one statement), a lease ahead so the cron can't deliver
 * one while this does; then as many as fit are delivered straight away, which clears their marker, and
 * the rest are made due for the cron's next run. If this is cut off, the cron takes over after the lease.
 */
export async function deliverMany(env: Env, ids: string[], opts: { alreadyUsed?: number; now?: number } = {}): Promise<number> {
  if (ids.length === 0) return 0;
  const now = opts.now ?? Date.now();
  const budget = withQueryBudget(env, getLimits(env).queriesPerInvocation, opts.alreadyUsed ?? 0);
  const db = getDb(budget.env);

  await db.update(submissions).set({ retryAt: now + DELIVERY_LEASE_MS }).where(inArray(submissions.id, inList(ids)));

  let delivered = 0;
  for (const id of ids) {
    if (!budget.has(QUERIES_PER_DELIVERY)) break;
    await deliverSubmission(budget.env, id, now);
    delivered++;
  }
  // The query budget's safety margin leaves room for this one.
  const rest = ids.slice(delivered);
  if (rest.length) await db.update(submissions).set({ retryAt: now }).where(inArray(submissions.id, inList(rest)));
  return delivered;
}
