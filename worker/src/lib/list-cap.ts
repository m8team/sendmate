import type { FormStatus, Limits } from "@sendm8/shared";

/**
 * How many people a list can hold now: an account list's cap, an unconfirmed no-account list's, or a
 * confirmed no-account list's. The sign-up route enforces it; the admin console shows it, so both read it here.
 */
export function listCap(limits: Limits, list: { userId: string | null; status: FormStatus }): number {
  if (list.userId) return limits.subscribersPerList;
  return list.status === "pending_confirmation" ? limits.subscribersPerUnconfirmedList : limits.subscribersPerUnclaimedList;
}

/** listCap() as SQL over a `forms` row aliased `f`. The caps are numbers from config, so they're written in. */
export function listCapSql(limits: Limits): string {
  const n = (v: number) => String(Math.trunc(Number(v)) || 0);
  return `(CASE WHEN f.user_id IS NOT NULL THEN ${n(limits.subscribersPerList)} WHEN f.status = 'pending_confirmation' THEN ${n(limits.subscribersPerUnconfirmedList)} ELSE ${n(limits.subscribersPerUnclaimedList)} END)`;
}

/** A list counts as nearly full from this share of its cap: when its owner is warned (pipeline/limit-warnings.ts). */
export const NEAR_CAP = 0.8;
