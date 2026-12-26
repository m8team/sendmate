import { bigMailProvider } from "@sendm8/shared";
import { getLimits } from "../config";
import { hmacHex } from "../lib/crypto";
import { inboxKey } from "../lib/email-address";
import type { ParsedSubmission } from "./parse";

/** The spam reason a message held for opening one no-account form too many with the same text carries. */
export const SAME_TEXT = "same_text";

/**
 * usage_daily scope: one row per new no-account form that would email its owner. The scope id is
 * `<text>:<owner>`, both keyed hashes, and `day` is the moment itself (`2026-09-14T08:30:00.000Z`), which
 * sorts after its own day's key, so the daily cleanup removes these rows with the rest.
 */
const SAME_TEXT_SCOPE = "same_text";

/** More than anyone types into a first message, so a long one costs no more than a short one. */
const MAX_CHARS = 20_000;

/**
 * What a message says, for telling whether another says the same: the words of its values and subject, lower
 * case, without accents, punctuation or invisible characters. Email addresses are left out, since a script
 * often fills in the one it posts to, and every number reads as "0", so a login code or an order number that
 * changes each time still matches. Field names are left out too. Null when there's nothing left to compare.
 */
export function sameTextKey({ fields, special }: Pick<ParsedSubmission, "fields" | "special">): string | null {
  const text = [special._subject ?? "", ...Object.values(fields).flat()]
    .join("\n")
    .slice(0, MAX_CHARS)
    .normalize("NFKD")
    .replace(/[\p{M}\p{Cf}]/gu, "")
    .toLowerCase()
    .replace(/[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,255}/g, " ")
    .replace(/[^\p{L}\p{Nd}]+/gu, " ")
    .replace(/\p{Nd}(?: ?\p{Nd})*/gu, "0")
    .trim();
  return text || null;
}

/**
 * Who a new form counts as. The inbox, so one person's +tags and Gmail dots are one. On a company's own
 * domain, everything opened from one network is one too: someone setting up info@, sales@ and support@ for
 * their site sends the same test to each. A script that changes IP each time still counts every address.
 */
function ownerKey(email: string, networkHash: string | null): string {
  const inbox = inboxKey(email);
  const domain = inbox.slice(inbox.lastIndexOf("@") + 1);
  return networkHash && !bigMailProvider(domain) ? `${domain} from ${networkHash}` : inbox;
}

/**
 * Whether a message about to open a no-account form says what several others, for different people, have just
 * said. Someone testing whether sendm8 would send login codes (26 Dec 2026) opened nine forms in six minutes
 * with one text, each from its own IP, so no per-IP limit saw it and every address got a confirmation email.
 *
 * Returns the text's keyed hash when this one should be held, or null. Every form counts, held ones too, so
 * a script stays held for as long as it keeps going. The row is written and the count read in one
 * transaction, so of two requests at once one always sees the other. The text itself is never stored.
 *
 * Unrelated people do send the same words ("Test", "probe"), because AI builders make up the same test
 * message. What tells them apart is time, not wording, so the window is short: limits.sameTextForms and
 * limits.sameTextMinutes.
 */
export async function sameTextOpeners(env: Env, parsed: Pick<ParsedSubmission, "fields" | "special">, email: string, networkHash: string | null, now: number): Promise<string | null> {
  const { sameTextForms, sameTextMinutes } = getLimits(env);
  const key = sameTextForms > 0 ? sameTextKey(parsed) : null;
  if (!key) return null;
  const hash = async (value: string) => (await hmacHex(env.IP_HASH_SECRET, value)).slice(0, 32);
  const [text, owner] = await Promise.all([hash(`same-text:${key}`), hash(`same-text-owner:${ownerKey(email, networkHash)}`)]);
  const [, counted] = await env.DB.batch<{ owners: number }>([
    env.DB.prepare("INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES (?1, ?2, ?3, 0, 1) ON CONFLICT DO NOTHING").bind(
      SAME_TEXT_SCOPE,
      `${text}:${owner}`,
      new Date(now).toISOString(),
    ),
    // ';' follows ':', so this reads just the text's own rows from the primary key.
    env.DB.prepare("SELECT count(DISTINCT scope_id) AS owners FROM usage_daily WHERE scope = ?1 AND scope_id > ?2 AND scope_id < ?3 AND day > ?4").bind(
      SAME_TEXT_SCOPE,
      `${text}:`,
      `${text};`,
      new Date(now - sameTextMinutes * 60_000).toISOString(),
    ),
  ]);
  return (counted?.results[0]?.owners ?? 0) >= sameTextForms ? text : null;
}
