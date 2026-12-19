import { eq } from "drizzle-orm";
import { getDb } from "../db/client";
import { instanceSettings } from "../db/schema";

/**
 * The admin's emergency switch for no-account forms. While it's on, a submission that would create a new
 * email endpoint (`/f/you@example.com` for an address that has no form yet) is refused before anything is
 * stored or emailed. Existing endpoints and account forms keep working.
 *
 * It sits next to load shedding (lib/usage.ts), which the hourly cron turns on by itself when D1 nears its
 * limits and which also refuses new endpoints. That one is automatic and lasts the UTC day; this one is
 * a person's decision and stays on until someone turns it off.
 */
export const PAUSE_NEW_ENDPOINTS = "pause_new_email_endpoints";

export interface PauseState {
  since: number;
  reason: string | null;
  by: string | null;
}

/** The pause, if it's on. Absent row = off. */
export async function newEndpointsPause(env: Env): Promise<PauseState | null> {
  const row = await getDb(env).select({ value: instanceSettings.value }).from(instanceSettings).where(eq(instanceSettings.key, PAUSE_NEW_ENDPOINTS)).get();
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<PauseState>;
    return { since: Number(parsed.since) || 0, reason: parsed.reason ?? null, by: parsed.by ?? null };
  } catch {
    // A value we can't read still means someone switched it on.
    return { since: 0, reason: null, by: null };
  }
}

export async function setNewEndpointsPause(env: Env, on: boolean, details: { reason?: string | null; by: string }, now = Date.now()) {
  const db = getDb(env);
  if (!on) {
    await db.delete(instanceSettings).where(eq(instanceSettings.key, PAUSE_NEW_ENDPOINTS));
    return null;
  }
  const state: PauseState = { since: now, reason: details.reason ?? null, by: details.by };
  await db
    .insert(instanceSettings)
    .values({ key: PAUSE_NEW_ENDPOINTS, value: JSON.stringify(state), updatedAt: now })
    .onConflictDoUpdate({ target: instanceSettings.key, set: { value: JSON.stringify(state), updatedAt: now } });
  return state;
}
