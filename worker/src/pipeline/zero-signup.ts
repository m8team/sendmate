import { DECLINED_REASON, defaultFormName, type FormKind, type SubmissionMeta, type SubmissionStatus } from "@sendm8/shared";
import { isLocale, type Locale } from "@sendm8/shared/i18n";
import { languageUrl } from "../lib/language-link";
import { and, asc, count, eq, gte, inArray, isNull, lt, not, or, sql } from "drizzle-orm";
import type { SessionUser } from "../app";
import { getLimits } from "../config";
import { getDb, type BatchItem, type BatchList, type Db, type FormRow } from "../db/client";
import { channels, emailAddresses, forms, submissions, subscribers } from "../db/schema";
import { claimConfirmationEmail, claimCount, claimCounter, confirmationEmailBlocked, release, releaseConfirmationEmail } from "../email/budget";
import { isSuppressed } from "../email/suppression";
import type { SendResult } from "../email/resend";
import { sendSystemEmail, type OutgoingEmail } from "../email/sender";
import { zeroSignupConfirmEmail, zeroSignupListConfirmEmail, zeroSignupListReminderEmail, zeroSignupReminderEmail } from "../email/templates";
import { findByToken, findTokenAddress, tokenExpired, VERIFICATION_TTL_MS } from "../email/verification";
import { deleteSubmissionFiles, submissionsWithFiles } from "../files/storage";
import { captureError } from "../ops/errors";
import { sha256Hex } from "../lib/crypto";
import { inboxKey, ownDomain, ownedInbox, plusVariantsRange, reachesInboxOf, undeliverableDomain } from "../lib/email-address";
import { isLocalHost, parseHttpUrl } from "../lib/http";
import { newFormId, newId } from "../lib/ids";
import { decryptJson, encryptJson, randomToken } from "../lib/secrets";
import { dayKey, hourKey } from "../lib/time";
import { unsubscribeHeaders } from "../lib/unsubscribe-link";
import { urls } from "../lib/urls";
import { withQueryBudget, type QueryBudget } from "../lib/query-budget";
import { AI_CHECK_QUERIES, applyAiSpamCheck } from "./ai-spam";
import { disposableDomain, fromBrowser } from "./spam";
import { freeDomainForm } from "./domain-forms";
import { DELIVERY_LEASE_MS, deliverSubmission, type EmailChannelConfig } from "./deliver";
import { deliverMany, QUERIES_PER_DELIVERY } from "./deliver-many";
import { copyHeardFromStatement } from "./heard-from-page";

/**
 * Zero-signup forms: `<form action="https://sendm8.com/f/you@example.com">`.
 * The first real submission creates an unclaimed form and emails the address once to confirm.
 * Nothing is delivered until they confirm; "Not me" disables the form for good.
 * Signing in with that (verified) email claims the form into the account.
 */

export { DECLINED_REASON };
const CONFIRM_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const BACKLOG_LIMIT = 25;

export function newZeroSignupForm(email: string, now: number, kind: FormKind = "form"): FormRow {
  return {
    id: newFormId(),
    userId: null,
    name: defaultFormName(email, kind),
    status: "pending_confirmation",
    allowedOrigins: [],
    redirectUrl: null,
    settings: { aiSpamScoring: true },
    ownerEmail: email,
    ownerInbox: inboxKey(email),
    turnstileSecretEnc: null,
    flaggedReason: null,
    reviewedAt: null,
    createdAt: now,
    kind,
    subscriberCount: 0,
  };
}

/** Caps how many new email endpoints one IP can create per day, so it can't be used to spam inboxes. */
export function claimZeroSignupSlot(env: Env, ipHash: string | null, now: number) {
  return claimCounter(env.DB, "zero_signup_ip", ipHash ?? "unknown", dayKey(now), getLimits(env).zeroSignupFormsPerIpPerDay);
}

/** Gives back a slot claimed with claimZeroSignupSlot when no new endpoint came of it. */
export function releaseZeroSignupSlot(env: Env, ipHash: string | null, now: number) {
  return release(env.DB, "zero_signup_ip", ipHash ?? "unknown", dayKey(now));
}

/**
 * Where an inbox stands, across every alias of it (`inboxKey()`): how many of its forms made in the last
 * 30 days wait for confirmation (older ones are forgotten, as reminders are, so three posts can't lock an
 * inbox out for good), and whether its owner has said "Not me" to any of them. "Not me" on one alias counts
 * for all of them, since the same person reads them all.
 */
export async function inboxStanding(env: Env, inbox: string, now = Date.now()): Promise<{ waiting: number; declined: boolean }> {
  const row = await env.DB.prepare(
    `SELECT coalesce(sum(status = 'pending_confirmation' AND created_at >= ?3), 0) AS waiting,
            coalesce(max(status = 'disabled' AND flagged_reason = ?2), 0) AS declined
     FROM forms WHERE owner_inbox = ?1 AND user_id IS NULL`,
  )
    .bind(inbox, DECLINED_REASON, now - REMIND_WITHIN_MS)
    .first<{ waiting: number; declined: number }>();
  return { waiting: row?.waiting ?? 0, declined: Boolean(row?.declined) };
}

/** The inbox a no-account form's owner address lands in. */
export const formInbox = (form: Pick<FormRow, "ownerEmail" | "ownerInbox">): string | null => form.ownerInbox ?? (form.ownerEmail ? inboxKey(form.ownerEmail) : null);

/**
 * Counts a new email endpoint against the instance's hourly allowance. Returns how many have opened this
 * hour including this one, or null once this hour's are used up.
 */
export function claimZeroSignupHour(env: Env, now: number) {
  return claimCount(env.DB, "zero_signup_hour", "all", hourKey(now), getLimits(env).zeroSignupFormsPerHour);
}

/** Gives back a count claimed with claimZeroSignupHour when no new endpoint came of it. */
export function releaseZeroSignupHour(env: Env, now: number) {
  return release(env.DB, "zero_signup_hour", "all", hourKey(now));
}

const unclaimedAddress = (db: Db, email: string) =>
  db
    .select()
    .from(emailAddresses)
    .where(and(isNull(emailAddresses.userId), eq(emailAddresses.email, email)))
    .get();

/** Statements that create the form and its (unverified) recipient, batched with the first submission. */
export async function zeroSignupInserts(db: Db, form: FormRow): Promise<BatchItem[]> {
  const statements = [db.insert(forms).values(form)];
  if (!(await unclaimedAddress(db, form.ownerEmail!))) {
    return [...statements, db.insert(emailAddresses).values({ id: newId(), userId: null, email: form.ownerEmail!, createdAt: form.createdAt })];
  }
  return statements;
}

/** `hello@enerlattice.com` → `h…@enerlattice.com`: enough for the owner to recognise, not enough to harvest. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at > 0 ? `${email[0]}…${email.slice(at)}` : "…";
}

/**
 * `09:51 UTC on 22 December`: a time with its day, since the next link is usually tomorrow, and a bare
 * "after 09:51 UTC" read as minutes away. Always UTC, so whoever reads it converts the same moment.
 */
export const utcMoment = (ms: number) =>
  `${new Date(ms).toISOString().slice(11, 16)} UTC on ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(ms)}`;

/** The next UTC midnight after `now`, when the daily confirmation-email counts start again. */
const nextUtcDay = (now: number) => Math.floor(now / 86_400_000 + 1) * 86_400_000;

/** What pendingConfirmationNote found. */
export interface PendingConfirmation {
  /** For whoever posted: in the JSON answer, never on the thank-you page, since it names the address. */
  message: string;
  /**
   * What the default thank-you page may tell the form's owner: a link was emailed, or one is being emailed
   * now. Null when none went and none will (bounced, refused by Resend, allowance used up), so it says nothing.
   */
  link: "sent" | "sending" | null;
}

/**
 * What to tell whoever just posted to a form that's waiting for its owner to confirm. Without this,
 * a developer testing with curl sees `ok: true` every time and can't tell why nothing arrives.
 * Call it before the submission's own dispatch runs: it predicts what that dispatch will do. With `test`,
 * it's worded for a test submission, which isn't stored.
 */
export async function pendingConfirmationNote(env: Env, form: FormRow, now = Date.now(), opts: { test?: boolean } = {}): Promise<PendingConfirmation | null> {
  if (form.status !== "pending_confirmation" || !form.ownerEmail) return null;
  const confirmation = await env.DB.prepare(
    `SELECT a.token_sent_at AS sentAt, ${CONFIRMATION_BOUNCED} AS bounced,
            EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = a.email) AS suppressed,
            (SELECT emails FROM usage_daily WHERE scope = '${REFUSED_SCOPE}' AND scope_id = f.id AND day = ?2) AS refused,
            EXISTS (SELECT 1 FROM usage_daily WHERE scope = '${SWEEP_SCOPE}' AND scope_id = f.id AND day = ?3) AS triedToday
     FROM forms f JOIN email_addresses a ON a.email = f.owner_email AND a.user_id IS NULL
     WHERE f.id = ?1`,
  )
    .bind(form.id, dayKey(form.createdAt), dayKey(now))
    .first<{ sentAt: number | null; bounced: number; suppressed: number; refused: number | null; triedToday: number }>();
  const unsent = (message: string): PendingConfirmation => ({ message, link: null });
  const to = maskEmail(form.ownerEmail);
  // A list delivers nothing: confirming it is what makes it live (its public count, the owner's daily summary).
  const list = form.kind === "list";
  const stored = opts.test ? "Test received, nothing stored." : list ? "Signed up." : "Stored.";
  const then = list ? "The list goes live" : "Delivery starts";
  if (confirmation?.bounced) {
    return unsent(
      `${stored.slice(0, -1)}, but the confirmation email to ${to} bounced: that address can't receive mail, so ${list ? "the list can't be confirmed through it" : "nothing will be delivered to it"}. ` +
      `Check the address with the site's owner, and if it's wrong, post to the endpoint for the right one.`
    );
  }
  const starts = `${stored} ${then} once the owner confirms`;
  const sentAt = confirmation?.sentAt ?? null;
  if (sentAt === null || sentAt < now - CONFIRM_COOLDOWN_MS) {
    // Refused by Resend: this post sends nothing (sendOwnerConfirmation), so don't say a link is on its way.
    const refused = confirmation?.refused ?? 0;
    if (refused > 0 && refused < MAX_REFUSALS) {
      return unsent(`${starts}. The confirmation email to ${to} hasn't gone yet: our email provider isn't taking it right now. We'll keep trying, so there's no need to post again.`);
    }
    if (refused >= MAX_REFUSALS && confirmation?.triedToday) {
      return unsent(`${starts}, but we couldn't send the confirmation email to ${to}. Post again after ${utcMoment(nextUtcDay(now))} to try once more.`);
    }
    // Due another link, unless today's confirmation emails are used up: then say none went.
    const blocked = await confirmationEmailBlocked(env.DB, getLimits(env), formInbox(form)!, now);
    if (blocked === "inbox") {
      return unsent(
        `${starts}, but ${to} has already had today's confirmation emails, so no new link was sent. ` +
        `Ask the owner to use a link we sent earlier (check spam), or post again after ${utcMoment(nextUtcDay(now))} to send a new one.`
      );
    }
    if (blocked === "system") {
      return unsent(`${starts}, but we can't send confirmation emails right now, so no link went to ${to}. Post again after ${utcMoment(nextUtcDay(now))} to send one.`);
    }
    return {
      message: `${starts}: we're emailing a confirmation link to ${to} now. If it doesn't arrive, check spam.`,
      // Nothing is sent to a suppressed address (sendOwnerConfirmation).
      link: confirmation && !confirmation.suppressed ? "sending" : null,
    };
  }
  return {
    message:
      `${stored} ${then} once the owner clicks the confirmation link we emailed ${to} at ${utcMoment(sentAt)}. ` +
      `Check spam. We send one link per 24 hours, so the next can go after ${utcMoment(sentAt + CONFIRM_COOLDOWN_MS)}.`,
    link: "sent",
  };
}

/**
 * SQL, true when this form's own confirmation email hard-bounced: the owner address (`a`, unclaimed) was
 * last sent a link on or after the form (`f`) was made, and a bounce for it was recorded after that. Not a
 * complaint, and not a bounce from before the link went, since then no confirmation was sent for this form:
 * so it tells whoever posts no more than that the link they were told about didn't arrive.
 */
const CONFIRMATION_BOUNCED = `EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = a.email AND z.reason = 'bounce'
  AND a.token_sent_at IS NOT NULL AND a.token_sent_at >= f.created_at AND z.created_at >= a.token_sent_at)`;

export type ConfirmationStatus = "pending" | "active" | "paused" | "declined" | "disabled" | "deleted";

/** What a form's status link answers (routes/status.ts). Nothing about the form or its owner beyond this. */
export interface StatusReport {
  status: ConfirmationStatus;
  /** When the latest confirmation link was emailed, while the form waits for it. */
  confirmation_sent_at: string | null;
  /** While the form waits: when a new submission, or the owner on an expired link's page, can send a fresh link. */
  can_resend_at: string | null;
  /** The confirmation email to the owner's address bounced, so the address is likely mistyped. */
  confirmation_bounced: boolean;
}

const isoOrNull = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());

/** Where a form's confirmation stands, in one query. A form that no longer exists is "deleted". */
export async function confirmationStatus(env: Env, formId: string, now = Date.now()): Promise<StatusReport> {
  const row = await env.DB.prepare(
    `SELECT f.status, f.flagged_reason AS flaggedReason, a.token_sent_at AS sentAt, ${CONFIRMATION_BOUNCED} AS bounced
     FROM forms f LEFT JOIN email_addresses a ON a.email = f.owner_email AND a.user_id IS NULL
     WHERE f.id = ?1`,
  )
    .bind(formId)
    .first<{ status: FormRow["status"]; flaggedReason: string | null; sentAt: number | null; bounced: number }>();
  const settled = { confirmation_sent_at: null, can_resend_at: null, confirmation_bounced: false };
  if (!row) return { status: "deleted", ...settled };
  if (row.status === "pending_confirmation") {
    // Nothing more is ever sent to an address that bounced.
    const resendAt = row.bounced ? null : row.sentAt === null ? now : Math.max(now, row.sentAt + CONFIRM_COOLDOWN_MS);
    return { status: "pending", confirmation_sent_at: isoOrNull(row.sentAt), can_resend_at: isoOrNull(resendAt), confirmation_bounced: Boolean(row.bounced) };
  }
  const status = row.status === "disabled" ? (row.flaggedReason === DECLINED_REASON ? "declined" : "disabled") : row.status;
  return { status, ...settled };
}

/**
 * The first referrer that's a genuine public website, as a hostname. Not localhost, not an address you
 * can't send to (example.com, *.example, *.test…), and not sendm8 itself: all of those are free to forge.
 */
export function realWebsite(referrers: string | null, ownHost: string): string | null {
  for (const referrer of (referrers ?? "").split(",")) {
    const host = parseHttpUrl(referrer.trim())?.hostname.toLowerCase();
    if (!host || isLocalHost(host) || host === ownHost.toLowerCase()) continue;
    if (undeliverableDomain(`x@${host}`)) continue;
    return host;
  }
  return null;
}

/** A DNS label: letters, digits and inner hyphens, 1–63 long. */
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
/** A top-level domain that can be a public website's: letters, or an internationalised one. Never digits, so never an IP. */
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

/**
 * The website named in a submission's `_site` field, as a bare hostname: `example.com`, or the hostname of
 * a URL like `https://example.com/contact`. Null for anything else: free text, an IP address, localhost, a
 * domain that can't receive mail (example.com, *.test…) or sendm8's own. The confirmation email names it
 * when the request's Referer names no website, as what whoever set the form up said, not as fact.
 */
export function statedSite(value: string | undefined, ownHost: string): string | null {
  const raw = (value ?? "").trim().toLowerCase();
  if (!raw || raw.length > 300 || /\s/.test(raw)) return null;
  const url = parseHttpUrl(raw.includes("://") ? raw : `https://${raw}`);
  if (!url || url.username || url.password) return null;
  const host = url.hostname.replace(/\.$/, "");
  const labels = host.split(".");
  if (host.length > 253 || labels.length < 2 || !labels.every((label) => LABEL.test(label)) || !TLD.test(labels.at(-1)!)) return null;
  const own = ownHost.toLowerCase();
  if (isLocalHost(host) || host === own || host.endsWith(`.${own}`) || undeliverableDomain(`x@${host}`)) return null;
  return host;
}

/**
 * A day: when the first link runs out (VERIFICATION_TTL_MS), so its replacement is the only one that works, and
 * when the address may be emailed again (CONFIRM_COOLDOWN_MS). Waiting three days gained nothing: 6 of 360 owners
 * confirmed unprompted after the first day, and 10 of 34 did once reminded (Dec 2026).
 */
export const REMIND_AFTER_MS = CONFIRM_COOLDOWN_MS;
/** Older than this and the owner has clearly moved on; a reminder would just be noise. */
export const REMIND_WITHIN_MS = 30 * 24 * 60 * 60 * 1000;
const REMINDERS_PER_RUN = 5;
/**
 * Queries one reminder can spend: the reservation, the email budget (2), the send's own suppression check, and
 * when Resend refuses it, undoing it (4). A last refusal's error (5) and a rejected key's alert (2) are two
 * more than the budget's safety margin.
 */
const QUERIES_PER_REMINDER = 10;

interface ReminderRow {
  id: string;
  email: string;
  tokenHash: string | null;
  inbox: string | null;
  sentAt: number;
  waiting: number;
  referrers: string | null;
  locale: string | null;
}

/**
 * Once, and only once, nudges an email endpoint's owner whose confirmation went unanswered for a day
 * while real submissions wait. A third of endpoints were sitting unconfirmed, some with genuine
 * messages, usually because the one confirmation went to spam. Safe by construction: it only reaches
 * addresses we've already emailed, never twice (`reminded_at`), and inside the system-email budget and
 * the inbox's daily allowance of confirmation emails.
 *
 * A list's owner gets the same one reminder, in a list's words, when real people signed up from a real
 * website: until it's confirmed a list keeps at most subscribersPerUnconfirmedList people and then turns
 * the rest away. It goes to the owner address on the list's row, never to anyone on the list. An address
 * with forms waiting too gets the form reminder; the one link confirms both.
 *
 * Not while the sweep still owes the address a confirmation Resend refused (sendMissedConfirmations): it sends
 * that first, so two jobs don't ask Resend for one address, and the reminder follows a day later if it's needed.
 */
export async function sendConfirmationReminders(outerEnv: Env, now = Date.now(), budget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_REMINDER)) return 0;
  const env = budget.env;
  const ownSite = `%://${new URL(env.APP_URL).hostname}%`;
  const notOwed = `AND NOT EXISTS (SELECT 1 FROM usage_daily r CROSS JOIN forms o ON o.id = r.scope_id
         WHERE r.scope = '${REFUSED_SCOPE}' AND r.emails < ${MAX_REFUSALS} AND o.owner_email = a.email AND o.user_id IS NULL AND o.status = 'pending_confirmation')`;
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.email, a.token_hash AS tokenHash, a.token_sent_at AS sentAt,
            count(s.id) AS waiting,
            max(json_extract(f.settings, '$.locale')) AS locale, max(f.owner_inbox) AS inbox,
            (SELECT group_concat(DISTINCT json_extract(x.meta, '$.referrer')) FROM submissions x JOIN forms g ON g.id = x.form_id
              WHERE g.owner_email = a.email AND g.user_id IS NULL AND g.status = 'pending_confirmation' AND x.status = 'ok'
                AND json_extract(x.meta, '$.referrer') LIKE 'http%') AS referrers
     FROM email_addresses a
     JOIN forms f ON f.owner_email = a.email AND f.user_id IS NULL AND f.status = 'pending_confirmation'
     JOIN submissions s ON s.form_id = f.id AND s.status = 'ok'
     WHERE a.user_id IS NULL AND a.verified_at IS NULL AND a.reminded_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = a.email)
       ${notOwed}
       -- "Not me" on any alias of the same inbox stops reminders to all of them.
       AND NOT EXISTS (SELECT 1 FROM forms d WHERE d.owner_inbox = f.owner_inbox AND d.user_id IS NULL
                       AND d.status = 'disabled' AND d.flagged_reason = '${DECLINED_REASON}')
       AND a.token_sent_at BETWEEN ?1 AND ?2
       -- Only when a real website sent something: not just scripts, which is how sendm8 gets misused
       -- to message strangers (a support inbox, throwaway addresses).
       AND EXISTS (SELECT 1 FROM submissions w JOIN forms g ON g.id = w.form_id
                   WHERE g.owner_email = a.email AND g.user_id IS NULL AND g.status = 'pending_confirmation' AND w.status = 'ok'
                     AND json_extract(w.meta, '$.referrer') LIKE 'http%'
                     AND json_extract(w.meta, '$.referrer') NOT LIKE '%localhost%'
                     AND json_extract(w.meta, '$.referrer') NOT LIKE '%127.0.0.1%'
                     -- sendm8's own pages never post to email endpoints; claiming to is a forged Referer.
                     AND json_extract(w.meta, '$.referrer') NOT LIKE ?4)
     GROUP BY a.id
     ORDER BY a.token_sent_at
     LIMIT ?3`,
  )
    // The SQL only prefilters; realWebsite() below decides, so a reserved domain can't pass as a site.
    .bind(now - REMIND_WITHIN_MS, now - REMIND_AFTER_MS, 25, ownSite)
    .all<ReminderRow>();

  let sent = 0;
  for (const row of results) {
    if (sent >= REMINDERS_PER_RUN) break;
    const outcome = await sendReminder(env, budget, row, "form", now);
    if (outcome === "stop") break;
    if (outcome === "sent") sent++;
  }

  // Lists, the same way: a sign-up's page (its Referer, or the Origin a browser sends) stands in for a
  // submission's referrer. Addresses already reminded above are left out by `reminded_at`.
  if (sent >= REMINDERS_PER_RUN || !budget.has(1 + QUERIES_PER_REMINDER)) return sent;
  const lists = await env.DB.prepare(
    `SELECT a.id, a.email, a.token_hash AS tokenHash, a.token_sent_at AS sentAt,
            f.subscriber_count AS waiting, json_extract(f.settings, '$.locale') AS locale, f.owner_inbox AS inbox,
            (SELECT group_concat(DISTINCT x.source) FROM subscribers x WHERE x.list_id = f.id AND x.source LIKE 'http%') AS referrers
     FROM email_addresses a
     JOIN forms f ON f.owner_email = a.email AND f.user_id IS NULL AND f.status = 'pending_confirmation' AND f.kind = 'list'
     WHERE a.user_id IS NULL AND a.verified_at IS NULL AND a.reminded_at IS NULL AND f.subscriber_count > 0
       AND NOT EXISTS (SELECT 1 FROM email_suppressions z WHERE z.email = a.email)
       ${notOwed}
       AND NOT EXISTS (SELECT 1 FROM forms d WHERE d.owner_inbox = f.owner_inbox AND d.user_id IS NULL
                       AND d.status = 'disabled' AND d.flagged_reason = '${DECLINED_REASON}')
       AND a.token_sent_at BETWEEN ?1 AND ?2
       AND EXISTS (SELECT 1 FROM subscribers w WHERE w.list_id = f.id
                     AND w.source LIKE 'http%' AND w.source NOT LIKE '%localhost%' AND w.source NOT LIKE '%127.0.0.1%' AND w.source NOT LIKE ?4)
     ORDER BY a.token_sent_at
     LIMIT ?3`,
  )
    .bind(now - REMIND_WITHIN_MS, now - REMIND_AFTER_MS, 25, ownSite)
    .all<ReminderRow>();
  for (const row of lists.results) {
    if (sent >= REMINDERS_PER_RUN) break;
    const outcome = await sendReminder(env, budget, row, "list", now);
    if (outcome === "stop") break;
    if (outcome === "sent") sent++;
  }
  return sent;
}

/** One reminder: checks, reserves, claims the email budget and sends. "stop" when the query budget is spent. */
async function sendReminder(env: Env, budget: QueryBudget, row: ReminderRow, kind: FormKind, now: number): Promise<"sent" | "skipped" | "stop"> {
  // Endpoints made before throwaway and reserved domains were refused still exist; never remind them.
  if (disposableDomain(row.email) || undeliverableDomain(row.email) || ownDomain(row.email, env.APP_URL)) return "skipped";
  const site = realWebsite(row.referrers, new URL(env.APP_URL).hostname);
  if (!site) return "skipped";
  if (!budget.has(QUERIES_PER_REMINDER)) return "stop";
  const db = getDb(env);
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  // Reserved first and conditionally, so two overlapping runs can't both send it, and nothing is
  // claimed from the email budget for a reminder another run is already sending.
  const reserved = await db
    .update(emailAddresses)
    .set({ tokenHash, tokenSentAt: now, remindedAt: now })
    .where(and(eq(emailAddresses.id, row.id), isNull(emailAddresses.remindedAt), isNull(emailAddresses.verifiedAt)))
    .returning({ id: emailAddresses.id })
    .get();
  if (!reserved) return "skipped";
  // Today's confirmations for this inbox may be used up while the system budget isn't: put the
  // reservation back, so the reminder is still due another day, and try the next.
  if (!(await claimConfirmationEmail(env.DB, getLimits(env), row.inbox ?? inboxKey(row.email), now))) {
    await db
      .update(emailAddresses)
      .set({ tokenHash: row.tokenHash, tokenSentAt: row.sentAt, remindedAt: null })
      .where(and(eq(emailAddresses.id, row.id), eq(emailAddresses.tokenHash, tokenHash)));
    return "skipped";
  }
  const values = {
    email: row.email,
    site,
    waiting: row.waiting,
    confirmUrl: urls.confirmForm(env.APP_URL, token),
    firstSentAt: row.sentAt,
    locale: isLocale(row.locale) ? row.locale : undefined,
    languageUrl: await languageUrl(env, row.email),
  };
  const result = await sendConfirmationEmail(env, {
    // The owner address on the form's or list's own row: never anyone on a list.
    to: [row.email],
    ...(kind === "list" ? zeroSignupListReminderEmail({ ...values, cap: getLimits(env).subscribersPerUnconfirmedList }) : zeroSignupReminderEmail(values)),
    headers: await unsubscribeHeaders(env, "confirmation", row.id),
    // The link differs each time, and Resend refuses a key it has seen with another body.
    idempotencyKey: `remind:${tokenHash}`,
  });
  // Refused: due again at the next hourly run, as often as a confirmation is tried and no more.
  await settleConfirmation(env, result, { address: row, tokenHash, inbox: row.inbox ?? inboxKey(row.email), id: row.id, openedAt: row.sentAt, reminder: true }, now);
  return result.ok ? "sent" : "skipped";
}

/** How long a new endpoint is left to its own request, whose dispatch sends the first confirmation. */
export const SWEEP_WAIT_MS = 2 * 60_000;
/** How far back the minute job looks, except once an hour (SWEEP_WIDE_MINUTE), when it looks back REMIND_WITHIN_MS. */
export const SWEEP_RECENT_MS = 60 * 60_000;
/** The minute of each hour the sweep looks back over the whole month: away from :00, when the hourly job runs. */
export const SWEEP_WIDE_MINUTE = 30;
const SWEEPS_PER_RUN = 3;
/** usage_daily scope of the sweep's one try per endpoint per day (per hour while Resend refuses it). */
export const SWEEP_SCOPE = "confirm_sweep";
/**
 * usage_daily scope of an endpoint's confirmation emails that Resend refused, in one row: scope id the
 * endpoint (or the address, for its reminder), day the one it opened. It's there only while one is owed.
 */
export const REFUSED_SCOPE = "confirm_refused";
/** Refused this often, a confirmation is tried once a UTC day instead of once an hour. */
const HOURLY_REFUSALS = 12;
/** Refused this often, it's given up: half a day of hourly tries, then about five daily ones. */
export const MAX_REFUSALS = 18;
/**
 * Queries one try can spend: its count, the first message or sign-up, and sendOwnerConfirmation (the address,
 * the endpoints waiting, suppression, "Not me", the reservation, the email budget (2), the waiting count and
 * the send's own suppression check), then undoing it when Resend refuses (4). A last refusal's error (5) and
 * a rejected key's alert (2) are two more than the budget's safety margin.
 */
const QUERIES_PER_SWEEP = 17;

/**
 * The first confirmation for a no-account form or list whose request stopped before sending it. The request
 * sends it after the write that stores the first message (dispatchStored, or the list route), so a client
 * that hangs up right after that write can leave the endpoint waiting with no link ever sent, and nothing
 * else would send one: the retry job only queues deliveries for active forms, and the reminder only follows
 * a link that went. It's sent through sendOwnerConfirmation like any other, so its cooldown, the per-inbox and
 * system email budgets, suppression and "Not me" all apply, and its conditional update stops a double send
 * when the request's own dispatch is still running.
 *
 * Only for an endpoint that holds something for its owner: an `ok` message for a form, a sign-up for a list.
 * A form whose only messages were held, binned as spam or never got past the challenge is left alone, as the
 * request leaves it. Not in its first SWEEP_WAIT_MS, which belong to the request. Not past REMIND_WITHIN_MS,
 * after which the owner has moved on and the form is soon deleted. Not for an inbox with more endpoints
 * waiting than unconfirmedFormsPerInbox allows: only endpoints opened before that limit can be, and asking
 * about each of them would repeat the Dec 2026 subscription bombing.
 *
 * One try per endpoint per UTC day (a SWEEP_SCOPE count in usage_daily), whatever comes of it. A try that
 * sends nothing (a suppressed address, "Not me", our own domain, or today's email budgets used up) is tried
 * again the next day, when the budgets are new, and after REMIND_WITHIN_MS no more: never every minute.
 *
 * It also sends again what Resend refused in passing (a 429 or 5xx, counted under REFUSED_SCOPE), whatever
 * asked for it and however old the endpoint, so the checks above on what it holds and its inbox don't apply.
 * That's tried within a minute or so, then once per UTC hour, then once per UTC day from HOURLY_REFUSALS on
 * (a used-up Resend quota can take days to come back), and never past MAX_REFUSALS.
 *
 * `lookBack` is how far back to look: the minute job looks at the last hour, a small range on
 * forms_created_idx, and once an hour at the whole month. Returns how many confirmations went.
 */
export async function sendMissedConfirmations(
  outerEnv: Env,
  now = Date.now(),
  lookBack = SWEEP_RECENT_MS,
  budget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation),
): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_SWEEP)) return 0;
  const env = budget.env;
  const limits = getLimits(env);
  const since = now - Math.min(lookBack, REMIND_WITHIN_MS);
  const { results } = await env.DB.prepare(
    // CROSS JOIN keeps forms as the outer loop and the unary + keeps it off forms_user_idx, so the query reads
    // the range of forms_created_idx: without table statistics SQLite would rather read every no-account form.
    `SELECT f.id, f.created_at AS createdAt, NULL AS refused FROM forms f
     CROSS JOIN email_addresses a ON a.email = f.owner_email AND a.user_id IS NULL
     WHERE f.created_at BETWEEN ?1 AND ?2
       AND +f.user_id IS NULL AND f.status = 'pending_confirmation'
       AND a.token_sent_at IS NULL
       AND CASE WHEN f.kind = 'list' THEN f.subscriber_count > 0
                ELSE EXISTS (SELECT 1 FROM submissions s WHERE s.form_id = f.id AND s.status = 'ok') END
       AND NOT EXISTS (SELECT 1 FROM usage_daily u WHERE u.scope = '${SWEEP_SCOPE}' AND u.scope_id = f.id AND u.day = ?3)
       -- More than the inbox may have waiting: the OFFSET stops the count one row past the limit.
       AND NOT EXISTS (SELECT 1 FROM forms w WHERE w.owner_inbox = f.owner_inbox AND w.user_id IS NULL
                         AND w.status = 'pending_confirmation' AND w.created_at >= ?4 LIMIT 1 OFFSET ?5)
       AND NOT EXISTS (SELECT 1 FROM usage_daily x WHERE x.scope = '${REFUSED_SCOPE}' AND x.scope_id = f.id)
     UNION ALL
     SELECT f.id, f.created_at, r.emails FROM usage_daily r
     CROSS JOIN forms f ON f.id = r.scope_id
     CROSS JOIN email_addresses a ON a.email = f.owner_email AND a.user_id IS NULL
     WHERE r.scope = '${REFUSED_SCOPE}' AND r.emails < ${MAX_REFUSALS}
       AND +f.user_id IS NULL AND f.status = 'pending_confirmation'
       AND (a.token_sent_at IS NULL OR a.token_sent_at < ?8)
       AND NOT EXISTS (SELECT 1 FROM usage_daily u WHERE u.scope = '${SWEEP_SCOPE}' AND u.scope_id = f.id
                         AND u.day = CASE WHEN r.emails < ${HOURLY_REFUSALS} THEN ?7 ELSE ?3 END)
     ORDER BY createdAt
     LIMIT ?6`,
  )
    .bind(since, now - SWEEP_WAIT_MS, dayKey(now), now - REMIND_WITHIN_MS, limits.unconfirmedFormsPerInbox, SWEEPS_PER_RUN, hourKey(now), now - CONFIRM_COOLDOWN_MS)
    .all<{ id: string; refused: number | null }>();
  if (results.length === 0) return 0;

  const rows = await getDb(env)
    .select()
    .from(forms)
    .where(and(inArray(forms.id, results.map((r) => r.id)), eq(forms.status, "pending_confirmation")))
    .orderBy(asc(forms.createdAt))
    .all();
  const refusals = new Map(results.map((r) => [r.id, r.refused]));
  let sent = 0;
  for (const form of rows) {
    if (!budget.has(QUERIES_PER_SWEEP)) break;
    // Counted before trying, so a run that overlaps this one can't try it too.
    const period = (refusals.get(form.id) ?? HOURLY_REFUSALS) < HOURLY_REFUSALS ? hourKey(now) : dayKey(now);
    if (!(await claimCounter(env.DB, SWEEP_SCOPE, form.id, period, 1))) continue;
    // Worded from the first message or sign-up, as a fresh link for an expired one is.
    if (await resendConfirmation(env, form, now, { sweep: true })) sent++;
  }
  return sent;
}

/** The language stored on the forms waiting for this address, if any. */
export async function addressLocale(env: Env, email: string): Promise<Locale | null> {
  const row = await env.DB.prepare(
    "SELECT json_extract(settings, '$.locale') AS locale FROM forms WHERE owner_email = ?1 AND user_id IS NULL AND json_extract(settings, '$.locale') IS NOT NULL LIMIT 1",
  )
    .bind(email)
    .first<{ locale: string }>();
  return isLocale(row?.locale) ? row.locale : null;
}

/** The no-account forms and lists still waiting for this address's confirmation, and how many of them are lists. */
export async function endpointsWaiting(env: Env, email: string): Promise<{ ids: string[]; lists: number }> {
  const { results } = await env.DB.prepare("SELECT id, kind FROM forms WHERE owner_email = ?1 AND user_id IS NULL AND status = 'pending_confirmation'")
    .bind(email)
    .all<{ id: string; kind: FormKind }>();
  return { ids: results.map((r) => r.id), lists: results.filter((r) => r.kind === "list").length };
}

/**
 * For an address its owner already confirmed: what they were asked about again, if anything. That's the
 * form or list opened under it since, whether it still waits or they've said "Not me" to it. Forms only,
 * lists only or both; null when there's nothing of the kind.
 */
export async function askedAgain(env: Env, email: string): Promise<StoppedKinds | null> {
  const row = await env.DB.prepare(
    `SELECT count(*) AS n, coalesce(sum(kind = 'list'), 0) AS lists FROM forms
     WHERE owner_email = ?1 AND user_id IS NULL AND (status = 'pending_confirmation' OR (status = 'disabled' AND flagged_reason = ?2))`,
  )
    .bind(email, DECLINED_REASON)
    .first<{ n: number; lists: number }>();
  return row && row.n > 0 ? stoppedKinds(row.n, row.lists) : null;
}

/** True when everything waiting for this address's confirmation is a list, so the confirm page talks about a list. */
export async function onlyListsWaiting(env: Env, email: string): Promise<boolean> {
  const waiting = await endpointsWaiting(env, email);
  return waiting.ids.length > 0 && waiting.lists === waiting.ids.length;
}

/** Whether any form sending to this address is still outside an account, so its emails follow a language choice. */
export async function hasUnclaimedForms(env: Env, email: string): Promise<boolean> {
  return Boolean(await env.DB.prepare("SELECT 1 FROM forms WHERE owner_email = ?1 AND user_id IS NULL LIMIT 1").bind(email).first());
}

/** The owner picked a language on the confirm page: write their forms' emails in it from now on. */
export async function setAddressLocale(env: Env, email: string, locale: Locale) {
  await env.DB.prepare("UPDATE forms SET settings = json_set(settings, '$.locale', ?1) WHERE owner_email = ?2 AND user_id IS NULL")
    .bind(locale, email)
    .run();
}

/** What the request that stored a submission said about itself, which the confirmation email goes by. */
export interface SubmissionOrigin {
  referrer: string | null;
  userAgent: string | null;
  /** The `_site` it named, already checked with statedSite(). */
  site?: string | null;
  /**
   * Whether a script set it up, when that's known some other way than from `userAgent`. A list's sign-ups
   * keep no user agent, so a fresh link for a list says what is known and no more (resendConfirmation).
   */
  scripted?: boolean;
}

export const originOf = (meta: Pick<SubmissionMeta, "referrer" | "userAgent" | "special">): SubmissionOrigin => ({
  referrer: meta.referrer,
  userAgent: meta.userAgent,
  site: meta.special?._site ?? null,
});

/**
 * Posted by a script rather than from a page in a browser: no browser user agent, or no page address (the
 * submit route passes the Referer, or failing that the Origin a browser sends with a cross-site post). Over
 * half of new email endpoints start this way, an AI assistant setting the form up for someone, so their
 * owner may never have heard of sendm8.
 */
export const fromScript = (origin: SubmissionOrigin | null) => !fromBrowser(origin?.userAgent) || !origin?.referrer;

/**
 * Sends the one-off confirmation email, at most once per 24 hours per address, and within the inbox's
 * daily allowance across all its aliases.
 *
 * An address has one form and one list (`/f/you@…` and `/l/you@…`), and each is confirmed on its own: an
 * owner who confirmed their form is asked again when a list opens under the same address, and the other
 * way round. Whoever opened the second one may not be the owner, so it waits like any new endpoint.
 *
 * Once Resend has refused one, only the sweep (`sweep`) sends it again, at its own pace, so a busy form can't
 * ask Resend on every post while it's down. After the sweep gives up, a post may try once per UTC day.
 */
export async function sendOwnerConfirmation(env: Env, form: FormRow, origin: SubmissionOrigin | null, now = Date.now(), opts: { sweep?: boolean } = {}): Promise<boolean> {
  const db = getDb(env);
  // Never email our own domain on a submitter's say-so (endpoints made before that was refused still exist).
  if (ownDomain(form.ownerEmail, env.APP_URL)) return false;
  const address = await unclaimedAddress(db, form.ownerEmail!);
  if (!address) return false;
  // A confirmed address is only asked about an endpoint that still waits. The row is read fresh: the owner
  // may have confirmed it since `form` was.
  if (address.verifiedAt && !(await endpointsWaiting(env, address.email)).ids.includes(form.id)) return false;
  // A hard bounce means nothing we send there arrives: don't spend a confirmation (or the cooldown) on it.
  if (await isSuppressed(env.DB, address.email)) return false;
  // "Not me" on any alias of this inbox means no more email to any of them.
  const inbox = formInbox(form);
  if (inbox && (await inboxStanding(env, inbox)).declined) return false;

  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  // What Resend refused is the sweep's to send, until it's given up and today's try isn't used.
  const sweepsTurn = sql`EXISTS (SELECT 1 FROM usage_daily r WHERE r.scope = ${REFUSED_SCOPE} AND r.scope_id = ${form.id}
    AND (r.emails < ${MAX_REFUSALS} OR EXISTS (SELECT 1 FROM usage_daily u WHERE u.scope = ${SWEEP_SCOPE} AND u.scope_id = ${form.id} AND u.day = ${dayKey(now)})))`;
  // Conditional update: concurrent submissions can't both send a confirmation.
  const reserved = await db
    .update(emailAddresses)
    .set({ tokenHash, tokenSentAt: now })
    .where(and(eq(emailAddresses.id, address.id), or(isNull(emailAddresses.tokenSentAt), lt(emailAddresses.tokenSentAt, now - CONFIRM_COOLDOWN_MS)), opts.sweep ? undefined : not(sweepsTurn)))
    .returning({ id: emailAddresses.id })
    .get();
  if (!reserved) return false;

  if (!(await claimConfirmationEmail(env.DB, getLimits(env), inbox ?? inboxKey(address.email), now))) {
    // Put back what was there, not NULL: the last real send time is what the cooldown and the reminder go by.
    await db
      .update(emailAddresses)
      .set({ tokenHash: address.tokenHash, tokenSentAt: address.tokenSentAt })
      .where(and(eq(emailAddresses.id, address.id), eq(emailAddresses.tokenHash, tokenHash)));
    return false;
  }

  const list = form.kind === "list";
  // A list's sign-ups are its count: the row is read fresh, since more may have arrived since `form` was.
  const waiting = list
    ? await db.select({ n: forms.subscriberCount }).from(forms).where(eq(forms.id, form.id)).get()
    : await db
        .select({ n: count() })
        .from(submissions)
        .where(and(eq(submissions.formId, form.id), eq(submissions.status, "ok")))
        .get();
  // A site named in `_site` only stands in when the Referer names no real website (a script sends none).
  const claimedSite = origin?.site && !realWebsite(origin.referrer, new URL(env.APP_URL).hostname) ? origin.site : null;
  // The address on the form (the owner's) is the only recipient, for a list as for a form.
  const email = (list ? zeroSignupListConfirmEmail : zeroSignupConfirmEmail)({
    email: address.email,
    site: claimedSite ? null : (parseHttpUrl(origin?.referrer)?.hostname ?? null),
    claimedSite,
    scripted: origin?.scripted ?? fromScript(origin),
    // None when a test submission (`_test`), which isn't stored, set a form up. A list always has its first sign-up.
    waiting: list ? Math.max(waiting?.n ?? 0, 1) : (waiting?.n ?? 0),
    confirmUrl: urls.confirmForm(env.APP_URL, token),
    formEndpoint: `${env.APP_URL}/${list ? "l" : "f"}/${form.id}`,
    locale: form.settings.locale,
    languageUrl: await languageUrl(env, address.email),
  });
  const result = await sendConfirmationEmail(env, {
    to: [address.email],
    ...email,
    headers: await unsubscribeHeaders(env, "confirmation", address.id),
    idempotencyKey: `confirm:${tokenHash}`,
  });
  await settleConfirmation(env, result, { address: { ...address, sentAt: address.tokenSentAt }, tokenHash, inbox: inbox ?? inboxKey(address.email), id: form.id, openedAt: form.createdAt }, now);
  return result.ok;
}

/**
 * Sends a confirmation email, and once more straight away when no answer came back. Resend may have taken the
 * first, and only here is its link still known (the token is stored as a hash), so the very same email goes
 * with the same idempotency key: Resend sends it once at most. Only its yes settles it. A refusal of the
 * second says nothing about the first, so the result is still unsure.
 */
async function sendConfirmationEmail(env: Env, message: OutgoingEmail): Promise<SendResult> {
  const result = await sendSystemEmail(env, message);
  if (result.ok || !result.unsure) return result;
  const again = await sendSystemEmail(env, message);
  return again.ok ? again : result;
}

interface ReservedConfirmation {
  /** The address as it was before the reservation. */
  address: { id: string; email: string; tokenHash: string | null; sentAt: number | null };
  /** The reservation's own. */
  tokenHash: string;
  inbox: string;
  /** What its refusals are counted under (REFUSED_SCOPE), and when that opened. */
  id: string;
  openedAt: number;
  reminder?: boolean;
}

/**
 * What a confirmation email's result leaves behind.
 *
 * - Sent: nothing is owed to the address any more, since its one link confirms everything waiting for it.
 * - Refused: no email went, so the earlier link and its time go back, and so does what it took from the email
 *   budgets. A passing refusal (429, 5xx) is counted for the sweep to try again; any other counts as the last.
 * - Unsure: the owner may hold this link, and another would break it, so it stands as sent, budgets included.
 *
 * One that's given up, or may never have gone, is recorded as an error for the operator.
 */
async function settleConfirmation(env: Env, result: SendResult, sent: ReservedConfirmation, now: number) {
  if (result.ok || result.unsure) {
    await env.DB.prepare("DELETE FROM usage_daily WHERE scope = ?1 AND scope_id IN (SELECT id FROM forms WHERE owner_email = ?2 AND user_id IS NULL)")
      .bind(REFUSED_SCOPE, sent.address.email)
      .run();
    if (!result.ok) await captureError(env, new Error(`Confirmation email may not have been sent: ${result.error}`), { where: "confirmation email", id: sent.id });
    return;
  }
  // Together, and only while the reservation is still ours: a newer link, or an answer to one, isn't undone.
  const [counted] = await env.DB.batch<{ emails: number }>([
    env.DB.prepare(
      `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails)
       SELECT ?1, ?2, ?3, 0, ?4 WHERE EXISTS (SELECT 1 FROM email_addresses WHERE id = ?5 AND token_hash = ?6)
       ON CONFLICT (scope, scope_id, day) DO UPDATE SET emails = emails + excluded.emails
       RETURNING emails`,
    ).bind(REFUSED_SCOPE, sent.id, dayKey(sent.openedAt), result.retryable ? 1 : MAX_REFUSALS, sent.address.id, sent.tokenHash),
    // A reminder is due again unless that was its last try.
    env.DB.prepare(
      `UPDATE email_addresses SET token_hash = ?1, token_sent_at = ?2,
         reminded_at = CASE WHEN ?5 AND (SELECT emails FROM usage_daily WHERE scope = ?6 AND scope_id = ?7 AND day = ?8) < ${MAX_REFUSALS} THEN NULL ELSE reminded_at END
       WHERE id = ?3 AND token_hash = ?4`,
    ).bind(sent.address.tokenHash, sent.address.sentAt, sent.address.id, sent.tokenHash, sent.reminder ? 1 : 0, REFUSED_SCOPE, sent.id, dayKey(sent.openedAt)),
    releaseConfirmationEmail(env.DB, sent.inbox, now),
    // Today's try, for when they're down to one a day.
    env.DB.prepare("INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES (?1, ?2, ?3, 0, 1) ON CONFLICT DO NOTHING").bind(SWEEP_SCOPE, sent.id, dayKey(now)),
  ]);
  const refusals = counted!.results[0]?.emails ?? 0;
  if (refusals >= MAX_REFUSALS) await captureError(env, new Error(`Confirmation email given up: ${result.error}`), { where: "confirmation email", id: sent.id });
}

/**
 * The form an expired confirmation link was for, when a fresh link to the same address could still help:
 * the link is still the address's latest (so each link brings at most one fresh one), the address isn't
 * in an account, and a form or list of its still waits (an address confirmed for its form can still have a
 * list waiting, and the other way round). Null otherwise, and for a link that still works.
 */
export async function formForExpiredLink(env: Env, token: string, now = Date.now()): Promise<FormRow | null> {
  const db = getDb(env);
  const address = await findTokenAddress(db, token);
  if (!address || address.userId !== null || !tokenExpired(address, now)) return null;
  if (disposableDomain(address.email) || undeliverableDomain(address.email)) return null;
  const form = await db
    .select()
    .from(forms)
    .where(and(isNull(forms.userId), eq(forms.ownerEmail, address.email), eq(forms.status, "pending_confirmation")))
    .get();
  return form ?? null;
}

/**
 * Sends a fresh confirmation link for a form whose link expired, when its owner asks on the expired-link
 * page. It's a confirmation email like any other, so sendOwnerConfirmation's 24-hour cooldown, bounce and
 * "Not me" checks and the per-inbox daily cap all apply. It's worded from the submission that set the form up.
 */
export async function resendConfirmation(env: Env, form: FormRow, now = Date.now(), opts: { sweep?: boolean } = {}): Promise<boolean> {
  if (form.kind === "list") {
    // A list has no submissions: its first sign-up says where it came from. Only the page, never the address.
    const first = await getDb(env)
      .select({ source: subscribers.source })
      .from(subscribers)
      .where(eq(subscribers.listId, form.id))
      .orderBy(asc(subscribers.position))
      .limit(1)
      .get();
    // A sign-up keeps no user agent, so whether a script set the list up is only known when it named no page
    // at all (a browser always sends one). With a page, the email doesn't claim a script did it.
    return sendOwnerConfirmation(env, form, first ? { referrer: first.source, userAgent: null, scripted: !first.source } : null, now, opts);
  }
  const first = await getDb(env)
    .select({ meta: submissions.meta })
    .from(submissions)
    .where(and(eq(submissions.formId, form.id), eq(submissions.status, "ok")))
    .orderBy(asc(submissions.id))
    .limit(1)
    .get();
  return sendOwnerConfirmation(env, form, first ? originOf(first.meta) : null, now, opts);
}

/**
 * What to store as the retry time of a submission dispatchStored is about to deliver: queued for the cron
 * a lease ahead, in the same write that stores it, so a dispatch cut off partway is still delivered.
 * Delivering clears it, and so does binning it as spam. Nothing for a form waiting for confirmation (its
 * messages wait for the owner) or with notifications off.
 */
export function dispatchRetryAt(form: Pick<FormRow, "status" | "settings">, status: SubmissionStatus, now: number): number | null {
  return status === "ok" && form.status === "active" && form.settings.notifyMode !== "off" ? now + DELIVERY_LEASE_MS : null;
}

/** What happens after an `ok` submission is stored: deliver it, or ask the owner to confirm first. */
export async function dispatchStored(env: Env, form: FormRow, submissionId: string, origin: SubmissionOrigin | null) {
  if (form.status === "active") {
    if (form.settings.aiSpamScoring && env.AI) {
      const submission = await getDb(env).select().from(submissions).where(eq(submissions.id, submissionId)).get();
      // Spam caught here is never delivered.
      if (submission && (await applyAiSpamCheck(env, submission, form))) return;
    }
    if (form.settings.notifyMode !== "off") await deliverSubmission(env, submissionId);
  } else if (form.status === "pending_confirmation" && form.ownerEmail) {
    await sendOwnerConfirmation(env, form, origin);
  }
}

async function emailChannelStatements(env: Env, db: Db, formIds: string[], address: { id: string; email: string }, replaceAddressId?: string): Promise<BatchItem[]> {
  if (formIds.length === 0) return [];
  const addressId = address.id;
  const existing = await db
    .select()
    .from(channels)
    .where(and(inArray(channels.formId, formIds), eq(channels.type, "email")))
    .all();

  const statements: BatchItem[] = [];
  const covered = new Set<string>();
  for (const channel of existing) {
    const config = await decryptJson<EmailChannelConfig>(env, channel.configEnc);
    if (config.emailAddressId === addressId) covered.add(channel.formId);
    if (replaceAddressId && config.emailAddressId === replaceAddressId) {
      covered.add(channel.formId);
      statements.push(db.update(channels).set({ configEnc: await encryptJson(env, { emailAddressId: addressId }) }).where(eq(channels.id, channel.id)));
    }
  }
  for (const formId of formIds.filter((id) => !covered.has(id))) {
    statements.push(
      db.insert(channels).values({
        id: newId(),
        formId,
        type: "email",
        configEnc: await encryptJson(env, { emailAddressId: addressId } satisfies EmailChannelConfig),
        label: address.email,
        createdAt: Date.now(),
      }),
    );
  }
  return statements;
}

async function runBatch(db: Db, statements: BatchItem[]) {
  if (statements.length) await db.batch(statements as BatchList);
}

/**
 * Queues everything waiting on forms that are opening for the retry cron, a lease ahead. Batched with
 * the statement that opens them, so nothing is left waiting if the request stops before deliverBacklog
 * runs, and whatever deliverBacklog doesn't deliver itself, the cron does.
 */
function queueBacklog(db: Db, formIds: string[], now: number) {
  return db
    .update(submissions)
    .set({ retryAt: now + DELIVERY_LEASE_MS })
    .where(and(inArray(submissions.formId, formIds), eq(submissions.status, "ok"), sql`${submissions.deliveries} = '[]'`));
}

/**
 * Delivers what arrived while a form waited for confirmation, starting with the oldest BACKLOG_LIMIT.
 * Those submissions skipped the AI check (it only runs for active forms), so it runs here first and spam
 * is kept back. Everything was already queued for the retry cron when the form opened (queueBacklog), so
 * what doesn't fit this request's query budget goes out from there, and the cron runs the check first.
 * Nothing is held back unchecked: if the check can't run (the day's AI checks are used up), it's delivered.
 */
export async function deliverBacklog(env: Env, formIds: string[]) {
  if (formIds.length === 0) return;
  // The confirm request has already spent roughly this many queries.
  const budget = withQueryBudget(env, getLimits(env).queriesPerInvocation, 12);
  const db = getDb(budget.env);
  const [waiting, formRows] = await db.batch([
    db
      .select()
      .from(submissions)
      .where(and(inArray(submissions.formId, formIds), eq(submissions.status, "ok"), sql`${submissions.deliveries} = '[]'`))
      .orderBy(asc(submissions.id))
      .limit(BACKLOG_LIMIT),
    db.select({ id: forms.id, settings: forms.settings, ownerEmail: forms.ownerEmail, createdAt: forms.createdAt }).from(forms).where(inArray(forms.id, formIds)),
  ]);

  const scored = new Map(env.AI ? formRows.filter((f) => f.settings.aiSpamScoring).map((f) => [f.id, f]) : []);
  const deliver: string[] = [];
  for (const submission of waiting) {
    if (scored.has(submission.formId)) {
      // No room to check it and deliver it afterwards: the cron does both.
      if (!budget.has(AI_CHECK_QUERIES + QUERIES_PER_DELIVERY)) continue;
      if (await applyAiSpamCheck(budget.env, submission, scored.get(submission.formId))) continue;
    }
    deliver.push(submission.id);
  }
  await deliverMany(env, deliver, { alreadyUsed: budget.used() });
}

/**
 * A form's settings without the request that opened it (FormSettings.opener). It's kept only while nobody
 * has answered for the endpoint: once its owner confirms or claims it, its messages carry their own
 * details, which the owner can see and delete; on "Not me" its messages are deleted, and this goes with them.
 */
const withoutOpener = sql`json_remove(${forms.settings}, '$.opener')`;

export async function confirmZeroSignup(env: Env, token: string, now = Date.now()) {
  const db = getDb(env);
  const address = await findByToken(db, token, now);
  if (!address || address.userId !== null) return null;
  // Endpoints made before throwaway and reserved domains were refused still exist. Anyone can read a
  // throwaway inbox, so confirming one proves nothing.
  if (disposableDomain(address.email) || undeliverableDomain(address.email)) return null;

  const pending = await db
    .select({ id: forms.id, kind: forms.kind, createdAt: forms.createdAt })
    .from(forms)
    .where(and(isNull(forms.userId), eq(forms.ownerEmail, address.email), eq(forms.status, "pending_confirmation")))
    .all();
  const formIds = pending.map((f) => f.id);

  await runBatch(db, [
    ...(await freeDomainForm(env, db, address.email, pending, now)),
    // An address confirmed before (for its form, and now its list, or the other way round) keeps its first date.
    db.update(emailAddresses).set({ verifiedAt: address.verifiedAt ?? now, tokenHash: null, tokenSentAt: null }).where(eq(emailAddresses.id, address.id)),
    ...(formIds.length ? [db.update(forms).set({ status: "active", settings: withoutOpener }).where(inArray(forms.id, formIds)), queueBacklog(db, formIds, now)] : []),
    // Lists deliver nothing, so they get no email channel: their daily summary goes to the owner address itself.
    ...(await emailChannelStatements(env, db, pending.filter((f) => f.kind === "form").map((f) => f.id), address)),
  ]);
  return { addressId: address.id, email: address.email, formIds, forms: pending.filter((f) => f.kind === "form").map((f) => f.id), lists: pending.filter((f) => f.kind === "list").length };
}

export async function declineZeroSignup(env: Env, token: string, now = Date.now()) {
  const address = await findByToken(getDb(env), token, now);
  if (!address || address.userId !== null) return null;
  return declineAddress(env, address);
}

/**
 * "Not me" for a no-account address: its forms and lists are disabled for good, and what waited for it is
 * deleted. Only for an address nobody has claimed; callers check. An address its owner has already
 * confirmed (for a form, say) is only being asked about what still waits (the list someone opened under
 * it), so only that stops: what they confirmed carries on, with everything it holds. Says how many were
 * lists, so the page can say what stopped.
 */
export async function declineAddress(env: Env, address: { id: string; email: string; verifiedAt: number | null }) {
  const db = getDb(env);
  const owned = and(isNull(forms.userId), eq(forms.ownerEmail, address.email), address.verifiedAt ? eq(forms.status, "pending_confirmation") : undefined);
  const stopped = await db.select({ id: forms.id, kind: forms.kind }).from(forms).where(owned).all();
  const formIds = stopped.map((f) => f.id);
  const withFiles = await submissionsWithFiles(db, formIds);
  await runBatch(db, [
    db.update(emailAddresses).set({ tokenHash: null, tokenSentAt: null }).where(eq(emailAddresses.id, address.id)),
    ...(formIds.length
      ? [
          db.update(forms).set({ status: "disabled", flaggedReason: DECLINED_REASON, subscriberCount: 0, settings: withoutOpener }).where(inArray(forms.id, formIds)),
          db.delete(submissions).where(inArray(submissions.formId, formIds)),
          // "Not me" on a list: whoever set it up can't keep the sign-ups it gathered under this address.
          db.delete(subscribers).where(inArray(subscribers.listId, formIds)),
        ]
      : []),
  ]);
  await deleteSubmissionFiles(env, withFiles);
  return { email: address.email, formIds, lists: stopped.filter((f) => f.kind === "list").length };
}

/** What a page says stopped: only forms (or nothing known), only lists, or both. */
export type StoppedKinds = "forms" | "lists" | "mixed";

export const stoppedKinds = (total: number, lists: number): StoppedKinds => (lists === 0 ? "forms" : lists === total ? "lists" : "mixed");

/**
 * Whether the no-account forms and lists for this address are lists only, forms only or both, so a page
 * about them can say which. Only rows still outside an account count. "forms" when there are none.
 */
export async function addressKinds(env: Env, email: string): Promise<StoppedKinds> {
  const row = await env.DB.prepare("SELECT count(*) AS n, coalesce(sum(kind = 'list'), 0) AS lists FROM forms WHERE owner_email = ?1 AND user_id IS NULL")
    .bind(email)
    .first<{ n: number; lists: number }>();
  return stoppedKinds(row?.n ?? 0, row?.lists ?? 0);
}

const PENDING_PURGE_BATCH = 10;
const PENDING_PURGE_BATCHES = 3;
/** Queries one batch can spend: picking the forms, finding their files, the delete, and releasing storage (one global, one per form). */
const QUERIES_PER_PENDING_PURGE = 4 + PENDING_PURGE_BATCH;

/**
 * Deletes no-account forms left waiting for confirmation for longer than pendingFormRetentionDays, with
 * their submissions (by cascade) and stored files, a few small batches a day. Never while a link emailed
 * to the owner still works, so a fresh link never leads to a deleted form. The address's own record stays,
 * so its 24-hour cooldown still holds if someone posts to it again. Returns how many forms went.
 */
export async function deleteExpiredPendingForms(env: Env, now: number, budget: QueryBudget): Promise<number> {
  const days = getLimits(env).pendingFormRetentionDays;
  if (days <= 0) return 0;
  const db = getDb(budget.env);
  const expired = and(
    eq(forms.status, "pending_confirmation"),
    isNull(forms.userId),
    lt(forms.createdAt, now - days * 86_400_000),
    sql`NOT EXISTS (SELECT 1 FROM email_addresses a WHERE a.email = ${forms.ownerEmail} AND a.user_id IS NULL AND a.token_sent_at >= ${now - VERIFICATION_TTL_MS})`,
  );

  let deleted = 0;
  for (let batch = 0; batch < PENDING_PURGE_BATCHES && budget.has(QUERIES_PER_PENDING_PURGE); batch++) {
    const ids = (await db.select({ id: forms.id }).from(forms).where(expired).orderBy(asc(forms.createdAt)).limit(PENDING_PURGE_BATCH).all()).map((f) => f.id);
    if (ids.length === 0) break;
    const withFiles = await db
      .select({ formId: submissions.formId, meta: submissions.meta })
      .from(submissions)
      .where(sql`${inArray(submissions.formId, ids)} AND json_extract(${submissions.meta}, '$.files') IS NOT NULL`)
      .all();
    // The same conditions again as it deletes: the owner may have confirmed or signed in meanwhile.
    const gone = new Set((await db.delete(forms).where(and(inArray(forms.id, ids), expired)).returning({ id: forms.id })).map((f) => f.id));
    await deleteSubmissionFiles(budget.env, withFiles.filter((s) => gone.has(s.formId)));
    deleted += gone.size;
    if (ids.length < PENDING_PURGE_BATCH) break;
  }
  return deleted;
}

/**
 * Moves unclaimed forms into the user's account for the verified email they signed in with. Forms sent
 * to other spellings of the same inbox count too (a `+tag`, and for Gmail dots and googlemail.com; see
 * ownedInbox). Proving ownership is what confirming would have done,
 * so pending forms activate and a previous "Not me" is undone. Forms an admin disabled stay disabled.
 * Returns the claimed forms, and those that just opened, whose waiting messages need delivering.
 *
 * Not for the other addresses on the account, verified or not: agreeing to get an account's notifications
 * isn't agreeing to hand it your forms. Those move only when the address's owner chooses it, for the forms
 * the /verify page showed them (routes/pages.ts).
 */
export async function claimFormsForUser(env: Env, user: SessionUser): Promise<{ formIds: string[]; reopened: string[] }> {
  return claimFormsForAddresses(env, user.id, user.emailVerified ? [user.email] : []);
}

/**
 * What owning these addresses proves: the addresses themselves, lowercased, and every inbox their owner is
 * sure to own (ownedInbox: dots and googlemail.com for Gmail, +tags). Owning a throwaway or reserved-domain
 * address proves nothing, so those are left out.
 */
export function provenAddresses(owned: string[]): { emails: string[]; inboxes: string[] } {
  const emails = [...new Set(owned.map((e) => e.trim().toLowerCase()))].filter((e) => !disposableDomain(e) && !undeliverableDomain(e));
  return { emails, inboxes: [...new Set(emails.map(ownedInbox).filter((k): k is string => k !== null))] };
}

/**
 * Whether owning `proven` (provenAddresses) proves owning `address` too, whose inbox key is `inbox`: its
 * inbox is one they're sure to own, or mail to it reaches one of their addresses. The one rule claiming and
 * sign-in codes go by.
 */
export function ownsAddress(proven: { emails: string[]; inboxes: string[] }, address: string, inbox: string | null): boolean {
  return (inbox !== null && proven.inboxes.includes(inbox)) || proven.emails.some((email) => reachesInboxOf(address, email));
}

/** The forms and lists outside any account that owning these addresses proves are yours. */
async function unclaimedForms(db: Db, owned: string[]): Promise<FormRow[]> {
  const proven = provenAddresses(owned);
  const { emails, inboxes } = proven;
  if (emails.length === 0) return [];

  // Every spelling of an inbox the user is sure to own, by the stored inbox key; and by address too, for
  // forms whose key isn't filled in.
  const matches = emails.flatMap((email) => {
    const tagged = plusVariantsRange(email);
    return [eq(forms.ownerEmail, email), ...(tagged ? [and(gte(forms.ownerEmail, tagged[0]), lt(forms.ownerEmail, tagged[1]))] : [])];
  });
  const candidates = await db
    .select()
    .from(forms)
    .where(and(isNull(forms.userId), or(...matches, ...(inboxes.length ? [inArray(forms.ownerInbox, inboxes)] : []))))
    .all();
  // The ranges only narrow the query; this decides.
  return candidates.filter((f) => f.ownerEmail && ownsAddress(proven, f.ownerEmail, f.ownerInbox));
}

/** A form or list that would move into an account, and how many messages or sign-ups it holds. */
export type MovableForm = { id: string; kind: FormKind; holds: number };

/** What claimFormsForAddresses would move for this address, to show its owner before they choose. */
export async function movableForms(env: Env, email: string): Promise<MovableForm[]> {
  const ids = (await unclaimedForms(getDb(env), [email])).map((f) => f.id);
  if (ids.length === 0) return [];
  // The ids as one JSON value: an inbox can have more forms than a query takes parameters.
  const { results } = await env.DB.prepare(
    `SELECT f.id, f.kind, CASE WHEN f.kind = 'list' THEN f.subscriber_count ELSE (SELECT count(*) FROM submissions s WHERE s.form_id = f.id) END AS holds
     FROM forms f WHERE f.id IN (SELECT value FROM json_each(?1))`,
  )
    .bind(JSON.stringify(ids))
    .all<MovableForm>();
  return results;
}

/**
 * The claiming itself, for addresses whose owner signed in with them, or chose to move their forms to
 * `userId`. With `shown`, only the forms they were shown: an address with one that turned up since keeps
 * them all, as they share its address row.
 */
export async function claimFormsForAddresses(env: Env, userId: string, owned: string[], shown?: string[]): Promise<{ formIds: string[]; reopened: string[] }> {
  const db = getDb(env);
  const found = await unclaimedForms(db, owned);
  const changed = new Set(shown ? found.filter((f) => !shown.includes(f.id)).map((f) => f.ownerEmail) : []);
  const unclaimed = found.filter((f) => !changed.has(f.ownerEmail));
  if (unclaimed.length === 0) return { formIds: [], reopened: [] };

  const now = Date.now();
  const statements: BatchItem[] = [];
  const reopened: string[] = [];
  const byAddress = new Map<string, FormRow[]>();
  for (const form of unclaimed) byAddress.set(form.ownerEmail!, [...(byAddress.get(form.ownerEmail!) ?? []), form]);

  // Answers to "How did you hear about sendm8?" given on the confirmed page, by the addresses coming in.
  const answers: (typeof emailAddresses.$inferSelect | undefined)[] = [];
  for (const [address, group] of byAddress) {
    const [nullAddress, userAddress] = await Promise.all([
      unclaimedAddress(db, address),
      db
        .select()
        .from(emailAddresses)
        .where(and(eq(emailAddresses.userId, userId), eq(emailAddresses.email, address)))
        .get(),
    ]);

    answers.push(nullAddress);
    let addressId: string;
    if (userAddress) {
      addressId = userAddress.id;
      if (!userAddress.verifiedAt) statements.push(db.update(emailAddresses).set({ verifiedAt: now }).where(eq(emailAddresses.id, userAddress.id)));
    } else if (nullAddress) {
      addressId = nullAddress.id;
      statements.push(
        db
          .update(emailAddresses)
          .set({ userId, verifiedAt: nullAddress.verifiedAt ?? now, tokenHash: null, tokenSentAt: null })
          .where(eq(emailAddresses.id, nullAddress.id)),
      );
    } else {
      addressId = newId();
      statements.push(db.insert(emailAddresses).values({ id: addressId, userId, email: address, verifiedAt: now, createdAt: now }));
    }

    for (const form of group) {
      const declined = form.flaggedReason === DECLINED_REASON;
      const reopen = form.status === "pending_confirmation" || (form.status === "disabled" && declined);
      if (reopen) reopened.push(form.id);
      statements.push(
        db
          .update(forms)
          .set({ userId, status: reopen ? "active" : form.status, flaggedReason: declined ? null : form.flaggedReason, settings: withoutOpener })
          .where(eq(forms.id, form.id)),
      );
    }

    statements.push(...(await freeDomainForm(env, db, address, group, now)));

    const replace = userAddress && nullAddress ? nullAddress.id : undefined;
    // Channel statements must be built before the old address is deleted. Lists deliver nothing, so get none.
    const formIds = group.filter((f) => f.kind === "form").map((f) => f.id);
    statements.push(...(await emailChannelStatements(env, db, formIds, { id: addressId, email: address }, replace)));
    if (replace) statements.push(db.delete(emailAddresses).where(eq(emailAddresses.id, replace)));
  }

  if (reopened.length) statements.push(queueBacklog(db, reopened, now));
  // So an owner who answered on the confirmed page isn't asked again in the dashboard.
  const heardFrom = copyHeardFromStatement(db, userId, answers);
  if (heardFrom) statements.push(heardFrom);
  await runBatch(db, statements);
  return { formIds: unclaimed.map((f) => f.id), reopened };
}
