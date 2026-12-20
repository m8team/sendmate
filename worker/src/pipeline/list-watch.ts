import { getLimits } from "../config";
import type { FormRow } from "../db/client";
import { claimCount } from "../email/budget";
import { parseHttpUrl } from "../lib/http";
import { dayKey } from "../lib/time";
import { alertListFields, alertListSurge } from "../ops/events";
import type { SignUp } from "./sign-up";
import { watchFieldName } from "./spam";

/**
 * What the operator is told about a list, beyond its counts: a burst of sign-ups, and a sign-up form that
 * asks for things a waitlist has no use for. Both are how a list gets misused (a script filling it, a
 * phishing page using it as its drop) and neither is refused here: the operator looks, then disables the
 * list or blocks its owner from the admin console. Nothing in this file reads what a person typed, only
 * field names, times, pages and IP hashes.
 */

type List = Pick<FormRow, "id" | "name" | "userId" | "ownerEmail">;

/** usage_daily scope: sign-ups whose form sent a refused (password-like) field, per `<list id>:<field name>` and day. */
export const REFUSED_FIELD_SCOPE = "list_refused_field";

/** Refused field names recorded per sign-up: the set of names that are refused is small, and a page sends a few at most. */
const REFUSED_NAMES_PER_SIGN_UP = 5;

/** The address the list's owner is reached at: the account's, or the one in a no-account list's endpoint. */
async function ownerEmail(env: Env, list: List): Promise<string | null> {
  if (!list.userId) return list.ownerEmail;
  return (await env.DB.prepare("SELECT email FROM user WHERE id = ?1").bind(list.userId).first<{ email: string }>())?.email ?? null;
}

/** The fields this sign-up's form sent that are worth an operator's look: refused ones, and kept ones on the watch list. */
export function sensitiveFields(signUp: Pick<SignUp, "fields" | "refused">): { refused: string[]; watch: string[] } {
  return { refused: signUp.refused.slice(0, REFUSED_NAMES_PER_SIGN_UP), watch: Object.keys(signUp.fields).filter(watchFieldName) };
}

/**
 * Notes that a list's form asked for sensitive-looking fields: counts each refused name for the admin
 * console (they're never stored with the sign-up, so this is the only trace of them) and tells the operator,
 * once per list a day. Call it only when sensitiveFields() found something, so an ordinary sign-up costs nothing.
 */
export async function noteSensitiveFields(env: Env, list: List, found: { refused: string[]; watch: string[] }, source: string | null, now = Date.now()): Promise<void> {
  const day = dayKey(now);
  for (const name of found.refused) await claimCount(env.DB, REFUSED_FIELD_SCOPE, `${list.id}:${name}`, day, Number.MAX_SAFE_INTEGER);
  alertListFields(env, list, { ...found, site: parseHttpUrl(source)?.hostname ?? null, ownerEmail: await ownerEmail(env, list) });
}

/** True for the sign-ups after which a burst is looked for: every limits.listSurgeSignUps-th place on a list. */
export function surgeCheckDue(env: Env, position: number): boolean {
  const step = getLimits(env).listSurgeSignUps;
  return step > 0 && position % step === 0;
}

/**
 * Tells the operator when the last limits.listSurgeSignUps places on a list were all taken within
 * listSurgeMinutes. Each place is given out once, so each check runs once, and only when surgeCheckDue().
 * Reads through the list's position index: the burst's start, how many IP addresses were behind it and how
 * many sign-ups named no page (a script's mark). Returns whether it was a burst.
 */
export async function alertIfListSurging(env: Env, list: List, place: { position: number; count: number }, cap: number, now = Date.now()): Promise<boolean> {
  const { listSurgeSignUps: step, listSurgeMinutes: minutes } = getLimits(env);
  if (step <= 0) return false;
  const run = "list_id = ?1 AND position > ?2 AND position <= ?3";
  const row = await env.DB.prepare(
    `SELECT min(created_at) AS first, count(*) AS n, count(DISTINCT ip_hash) AS networks, coalesce(sum(source IS NULL), 0) AS noPage FROM subscribers WHERE ${run}`,
  )
    .bind(list.id, place.position - step, place.position)
    .first<{ first: number | null; n: number; networks: number; noPage: number }>();
  // Removals leave gaps in the places: with most of the run gone, there's no burst left to report.
  if (!row?.first || row.n < step / 2 || now - row.first > minutes * 60_000) return false;
  const top = await env.DB.prepare(`SELECT source FROM subscribers WHERE ${run} AND source IS NOT NULL GROUP BY source ORDER BY count(*) DESC LIMIT 1`)
    .bind(list.id, place.position - step, place.position)
    .first<{ source: string }>();
  alertListSurge(env, list, {
    signUps: row.n,
    minutes: Math.round((now - row.first) / 60_000),
    people: place.count,
    cap,
    networks: row.networks,
    noPage: row.noPage,
    site: parseHttpUrl(top?.source)?.hostname ?? null,
    ownerEmail: await ownerEmail(env, list),
  });
  return true;
}
