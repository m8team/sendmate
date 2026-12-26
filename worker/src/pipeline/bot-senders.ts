import { and, eq, gte, lt, ne, sql } from "drizzle-orm";
import type { getDb } from "../db/client";
import { submissions, usageDaily } from "../db/schema";
import { claimCount } from "../email/budget";
import { hmacHex } from "../lib/crypto";
import { dayKey } from "../lib/time";
import { generatedAddress } from "./spam";

/**
 * Addresses the form-filling tool has written from (botLeadSigns in spam.ts), so a form that gives it nothing
 * but an email field to fill can bin it too. It reached a contact form with only a topic, an email and a
 * message six times in Dec 2026, from two addresses that had already given themselves away on other forms.
 *
 * Anyone can type anyone's address into a form, so an address only goes on record when both hold:
 * - the address has the tool's own shape. An ordinary person's can't be put on record at all, whatever is
 *   posted in their name. 12 of the 14 addresses on bot leads so far don't have it, and some may be real people's;
 * - the rest of the message is the tool's without counting the address: its phone number, or both the company
 *   and the name. Real addresses do have that shape now and then (one applicant's in 881 senders), so the
 *   address can't be half of the evidence against itself.
 *
 * Only `bot_lead` counts. The other two bot rules gain nothing here: `leadgen_sender` goes by the address, so
 * it already works on every form, and no `placeholder_phone` sender has come back without the number. The AI
 * check and an owner's own spam marking never count: one wrong guess would follow a person everywhere.
 *
 * Replayed on all 3,698 stored messages, it bins those six and nothing else.
 *
 * Stored in `usage_daily` as scope `bot_sender`, scope_id `<keyed hash of the address>:<form id>`.
 */
export const BOT_SENDER_SCOPE = "bot_sender";
/** Counted under its own scope, so it's never read as a sender. */
export const BOT_SENDERS_TOTAL_SCOPE = "bot_senders_total";
/** New records a day, across all forms. Two writes each, so a flood of made-up addresses costs at most about 400. */
export const BOT_SENDERS_DAILY_CAP = 200;
/** How long a record counts. The tool writes every few days while it uses an address, then moves to another. */
export const BOT_SENDER_DAYS = 30;

/** The day this isolate saw reach the cap. */
let fullDay: string | null = null;

/** What an address is recorded and looked up under, or null for one that can never be on record: nearly all of them. */
export async function botSenderKey(env: Pick<Env, "IP_HASH_SECRET">, email: string | null): Promise<string | null> {
  if (!email || !generatedAddress(email)) return null;
  return (await hmacHex(env.IP_HASH_SECRET, `bot-sender:${email}`)).slice(0, 32);
}

/** Whether a message's spam reasons put its sender on record: the tool's signs, leaving the address out. */
export function provesBotSender(reasons: string[]): boolean {
  const lead = reasons.find((reason) => reason.startsWith("bot_lead:"));
  const signs = lead?.slice("bot_lead:".length).split("+").filter((sign) => sign !== "address") ?? [];
  return signs.includes("phone") || signs.length >= 2;
}

/**
 * Finds a row if the sender is on record from another form. For the submit route's one batch of lookups.
 * An owner taking one of the sender's messages out of spam overrules it: on this form, whatever other forms
 * recorded, and everywhere for what was recorded on the owner's own form. That search only runs once there is
 * a record, so ordinary messages never pay for it.
 */
export function botSenderQuery(db: ReturnType<typeof getDb>, sender: string | null, email: string | null, formId: string, now: number) {
  const key = sender ?? "";
  return db
    .select({ day: usageDaily.day })
    .from(usageDaily)
    .where(
      and(
        eq(usageDaily.scope, BOT_SENDER_SCOPE),
        // ";" is the character after ":", so the range is exactly this sender's `<hash>:<form id>` rows.
        gte(usageDaily.scopeId, `${key}:`),
        lt(usageDaily.scopeId, `${key};`),
        ne(usageDaily.scopeId, `${key}:${formId}`),
        gte(usageDaily.day, dayKey(now - BOT_SENDER_DAYS * 86_400_000)),
        sql`not exists (
          select 1 from ${submissions}
          where ${submissions.formId} in (${formId}, substr(${usageDaily.scopeId}, ${key.length + 2}))
            and json_extract(${submissions.meta}, '$.ownerVerdict') = 'not_spam'
            and (lower(trim(json_extract(${submissions.meta}, '$.special._replyto'))) = ${email ?? ""}
              or exists (select 1 from json_each(${submissions.data}) where lower(trim(json_each.value)) = ${email ?? ""}))
        )`,
      ),
    )
    .limit(1);
}

/** Puts a sender on record from this form, once a day. Run it with waitUntil, off the response path; it never throws. */
export async function recordBotSender(env: Pick<Env, "DB">, sender: string, formId: string, now = Date.now()): Promise<void> {
  const day = dayKey(now);
  if (fullDay === day) return;
  try {
    // Null when it's already on record today, which writes nothing.
    if ((await claimCount(env.DB, BOT_SENDER_SCOPE, `${sender}:${formId}`, day, 1)) === null) return;
    const all = await claimCount(env.DB, BOT_SENDERS_TOTAL_SCOPE, "all", day, BOT_SENDERS_DAILY_CAP);
    if (all === null || all >= BOT_SENDERS_DAILY_CAP) fullDay = day;
  } catch {
    // A record is worth less than the request: never let it fail anything.
  }
}
