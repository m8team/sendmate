import { HEARD_FROM_DETAIL_MAX, HEARD_FROM_DETAIL_MINUTES, HEARD_FROM_SOURCES, heardFromGroup, type HeardFrom } from "@sendm8/shared";
import { sql } from "drizzle-orm";
import { getDb, type Db } from "../db/client";
import { emailAddresses, userSettings, verification } from "../db/schema";
import { sha256Hex } from "../lib/crypto";
import { newId, randomId } from "../lib/ids";

/**
 * "How did you hear about sendm8?" on the page after confirming a no-account form (routes/confirm.ts),
 * for the owners who never see the dashboard's question. Optional, one tap, plain HTML: a form of buttons.
 *
 * The answer can only be written through a ticket the confirmed page carries, so nobody can write answers
 * for addresses they didn't just confirm, nor more than one per confirmation:
 *
 * - A random ticket (260 bits), issued with the page. Only its hash is stored, as `heard-from:<hash>` in
 *   `verification` (like the "Open your dashboard" ticket, pipeline/open-dashboard.ts), with the address
 *   row it answers for. It works for HEARD_FROM_TICKET_MINUTES, once: spending it deletes it in the same
 *   statement that reads it. Unlike that ticket it needs no browser cookie: it can only add a survey
 *   answer to the address that was confirmed, which is worth nothing to anyone holding a copy.
 * - The POST must come from this site's own page (its Origin), so another site can't spend it.
 * - The answer is written once per address, never over one already there (from this page or an account).
 *   Answering issues a second ticket, for the optional name or few words on the next page, which works for
 *   HEARD_FROM_DETAIL_MINUTES and only updates that same answer, as the dashboard's does.
 *
 * Stored on the address row (email_addresses.heard_from…), and copied to the account's user_settings when
 * the address comes into an account that hasn't answered (copyHeardFromStatement, at claiming).
 */
export const HEARD_FROM_PATH = "/confirm/heard-from";
/** The confirmed page may sit open a while before anyone taps: longer than a sign-in code. */
export const HEARD_FROM_TICKET_MINUTES = 30;

type AddressRow = typeof emailAddresses.$inferSelect;

type AnswerTicket = { step: "answer"; addressId: string; email: string };
type DetailTicket = { step: "detail"; addressId: string; email: string; source: HeardFrom; at: number };
export type HeardFromTicket = AnswerTicket | DetailTicket;

const identifier = async (ticket: string) => `heard-from:${await sha256Hex(ticket)}`;

/** Stores a ticket for `value`, good for `minutes`. Returns the ticket to put in the page. */
export async function issueHeardFromTicket(env: Env, value: HeardFromTicket, minutes: number, now = Date.now()): Promise<string> {
  const ticket = randomId(52);
  await getDb(env)
    .insert(verification)
    .values({
      id: newId(),
      identifier: await identifier(ticket),
      value: JSON.stringify(value),
      expiresAt: new Date(now + minutes * 60_000),
      createdAt: new Date(now),
      updatedAt: new Date(now),
    });
  return ticket;
}

/** Spends a ticket: what it was for, or null when it's unknown, used or expired. Spent whatever the outcome. */
export async function spendHeardFromTicket(env: Env, ticket: string, now = Date.now()): Promise<HeardFromTicket | null> {
  if (!ticket || ticket.length > 100) return null;
  const row = await env.DB.prepare("DELETE FROM verification WHERE identifier = ?1 RETURNING value, expires_at AS expiresAt")
    .bind(await identifier(ticket))
    .first<{ value: string; expiresAt: number }>();
  if (!row || row.expiresAt <= now) return null;
  return JSON.parse(row.value) as HeardFromTicket;
}

/** A choice as posted by the page's buttons, if it is one. The legacy AI answers read as ai_tool. */
export function postedSource(value: unknown): HeardFrom | null {
  return typeof value === "string" && (HEARD_FROM_SOURCES as readonly string[]).includes(value) ? heardFromGroup(value as HeardFrom) : null;
}

/** The posted detail, trimmed and capped as the API caps it. Empty for none. */
export const postedDetail = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, HEARD_FROM_DETAIL_MAX) : "");

/**
 * Whether to ask this address: not when it has answered here before, nor when an account it belongs to
 * (one signing in with it, or holding it as an address) has answered or skipped the dashboard's question.
 * Two index lookups on email_addresses and user.
 */
export async function shouldAskHeardFrom(env: Env, address: { id: string; email: string }): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT EXISTS (SELECT 1 FROM email_addresses WHERE id = ?1 AND heard_from IS NOT NULL)
         OR EXISTS (SELECT 1 FROM user u JOIN user_settings us ON us.user_id = u.id WHERE u.email = ?2 AND us.heard_from IS NOT NULL)
         OR EXISTS (SELECT 1 FROM email_addresses a JOIN user_settings us ON us.user_id = a.user_id
                    WHERE a.email = ?2 AND a.user_id IS NOT NULL AND us.heard_from IS NOT NULL) AS answered`,
  )
    .bind(address.id, address.email)
    .first<{ answered: number }>();
  return !row?.answered;
}

/**
 * Writes the answer for the address the ticket was issued for, unless it already has one. If the address
 * came into an account meanwhile (the dashboard button in another tab), the account gets it too, when it
 * hasn't answered. Returns when the answer was stored, or null when there already was one.
 */
export async function recordAddressAnswer(env: Env, addressId: string, source: HeardFrom, now = Date.now()): Promise<number | null> {
  const [written] = await env.DB.batch([
    env.DB.prepare("UPDATE email_addresses SET heard_from = ?2, heard_from_detail = NULL, heard_from_at = ?3 WHERE id = ?1 AND heard_from IS NULL RETURNING id").bind(
      addressId,
      source,
      now,
    ),
    env.DB.prepare(copySql("WHERE a.id = ?1")).bind(addressId),
  ]);
  return written!.results.length ? now : null;
}

/** The optional name or few words, for the answer the detail ticket was issued with (and the account's copy of it). */
export async function recordAddressDetail(env: Env, ticket: DetailTicket, detail: string): Promise<void> {
  const value = detail || null;
  await env.DB.batch([
    env.DB.prepare("UPDATE email_addresses SET heard_from_detail = ?2 WHERE id = ?1 AND heard_from = ?3 AND heard_from_at = ?4").bind(ticket.addressId, value, ticket.source, ticket.at),
    // The account's copy carries the same time, so this only ever touches the answer given on the page.
    env.DB.prepare(
      `UPDATE user_settings SET heard_from_detail = ?2
       WHERE heard_from = ?3 AND heard_from_at = ?4 AND user_id = (SELECT user_id FROM email_addresses WHERE id = ?1)`,
    ).bind(ticket.addressId, value, ticket.source, ticket.at),
  ]);
}

/**
 * Copies an address's answer into its account's user_settings when the account has none, or only a skip:
 * a real answer says more. `where` picks the email_addresses rows (as `a`); only rows on an account count.
 * The time goes with it, which is what lets a later detail find the copy.
 */
function copySql(where: string): string {
  return `INSERT INTO user_settings (user_id, heard_from, heard_from_detail, heard_from_at)
    SELECT a.user_id, a.heard_from, a.heard_from_detail, a.heard_from_at FROM email_addresses a
    ${where} AND a.user_id IS NOT NULL AND a.heard_from IS NOT NULL
    ORDER BY a.heard_from_at LIMIT 1
    ON CONFLICT (user_id) DO UPDATE SET heard_from = excluded.heard_from, heard_from_detail = excluded.heard_from_detail, heard_from_at = excluded.heard_from_at
    WHERE user_settings.heard_from IS NULL OR user_settings.heard_from = 'skipped'`;
}

/**
 * For claiming (pipeline/zero-signup.ts): the statement that gives `userId` the answer one of the addresses
 * coming in gave on the confirmed page, the earliest when several did, if the account has none (or only a
 * skip). Built from the rows as read before the batch, since a row an account already had is deleted in it.
 */
export function copyHeardFromStatement(db: Db, userId: string, rows: (Pick<AddressRow, "heardFrom" | "heardFromDetail" | "heardFromAt"> | null | undefined)[]) {
  const answered = rows.filter((r): r is AddressRow => Boolean(r?.heardFrom && r.heardFromAt)).sort((a, b) => a.heardFromAt! - b.heardFromAt!)[0];
  if (!answered) return null;
  const values = { heardFrom: answered.heardFrom, heardFromDetail: answered.heardFromDetail, heardFromAt: answered.heardFromAt };
  return db
    .insert(userSettings)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: userSettings.userId, set: values, setWhere: sql`${userSettings.heardFrom} IS NULL OR ${userSettings.heardFrom} = 'skipped'` });
}

export { HEARD_FROM_DETAIL_MINUTES };
