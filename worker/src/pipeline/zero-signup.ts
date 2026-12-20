import type { SubmissionStatus } from "@sendm8/shared";
import { isLocale, type Locale } from "@sendm8/shared/i18n";
import { languageUrl } from "../lib/language-link";
import { and, asc, count, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { SessionUser } from "../app";
import { getLimits } from "../config";
import { getDb, type BatchItem, type BatchList, type Db, type FormRow } from "../db/client";
import { channels, emailAddresses, forms, submissions } from "../db/schema";
import { claimConfirmationEmail, claimCount, claimCounter, confirmationEmailBlocked, release } from "../email/budget";
import { isSuppressed } from "../email/suppression";
import { sendSystemEmail } from "../email/sender";
import { zeroSignupConfirmEmail, zeroSignupReminderEmail } from "../email/templates";
import { findByToken } from "../email/verification";
import { deleteSubmissionFiles, submissionsWithFiles } from "../files/storage";
import { sha256Hex } from "../lib/crypto";
import { inboxKey, ownDomain, ownedInbox, plusVariantsPattern, reachesInboxOf, undeliverableDomain } from "../lib/email-address";
import { isLocalHost, parseHttpUrl } from "../lib/http";
import { newFormId, newId } from "../lib/ids";
import { decryptJson, encryptJson, randomToken } from "../lib/secrets";
import { dayKey, hourKey } from "../lib/time";
import { unsubscribeHeaders } from "../lib/unsubscribe-link";
import { urls } from "../lib/urls";
import { withQueryBudget } from "../lib/query-budget";
import { AI_CHECK_QUERIES, applyAiSpamCheck } from "./ai-spam";
import { disposableDomain } from "./spam";
import { DELIVERY_LEASE_MS, deliverSubmission, type EmailChannelConfig } from "./deliver";
import { deliverMany, QUERIES_PER_DELIVERY } from "./deliver-many";

/**
 * Zero-signup forms: `<form action="https://sendm8.com/f/you@example.com">`.
 * The first real submission creates an unclaimed form and emails the address once to confirm.
 * Nothing is delivered until they confirm; "Not me" disables the form for good.
 * Signing in with that (verified) email claims the form into the account.
 */

export const DECLINED_REASON = "declined_by_recipient";
const CONFIRM_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const BACKLOG_LIMIT = 25;

export function newZeroSignupForm(email: string, now: number): FormRow {
  return {
    id: newFormId(),
    userId: null,
    name: `Form for ${email}`,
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

const utcTime = (ms: number) => `${new Date(ms).toISOString().slice(11, 16)} UTC`;

/**
 * What to tell whoever just posted to a form that's waiting for its owner to confirm. Without this,
 * a developer testing with curl sees `ok: true` every time and can't tell why nothing arrives.
 * Call it before the submission's own dispatch runs: it predicts what that dispatch will do.
 */
export async function pendingConfirmationNote(env: Env, form: FormRow, now = Date.now()): Promise<string | null> {
  if (form.status !== "pending_confirmation" || !form.ownerEmail) return null;
  const address = await unclaimedAddress(getDb(env), form.ownerEmail);
  const to = maskEmail(form.ownerEmail);
  const sentAt = address?.tokenSentAt ?? null;
  if (sentAt === null || sentAt < now - CONFIRM_COOLDOWN_MS) {
    // Due another link, unless today's confirmation emails are used up: then say none went.
    const blocked = await confirmationEmailBlocked(env.DB, getLimits(env), formInbox(form)!, now);
    if (blocked === "inbox") {
      return (
        `Stored. Delivery starts once the owner confirms, but ${to} has already had today's confirmation emails, so no new link was sent. ` +
        `Ask the owner to use a link we sent earlier (check spam), or post again after 00:00 UTC to send a new one.`
      );
    }
    if (blocked === "system") {
      return `Stored. Delivery starts once the owner confirms, but we can't send confirmation emails right now, so no link went to ${to}. Post again after 00:00 UTC to send one.`;
    }
    return `Stored. Delivery starts once the owner confirms: we're emailing a confirmation link to ${to} now. If it doesn't arrive, check spam.`;
  }
  return (
    `Stored. Delivery starts once the owner clicks the confirmation link we emailed ${to} at ${utcTime(sentAt)}. ` +
    `Check spam. We send one link per 24 hours, so the next can go after ${utcTime(sentAt + CONFIRM_COOLDOWN_MS)}.`
  );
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

const REMIND_AFTER_MS = 3 * 24 * 60 * 60 * 1000;
/** Older than this and the owner has clearly moved on; a reminder would just be noise. */
const REMIND_WITHIN_MS = 30 * 24 * 60 * 60 * 1000;
const REMINDERS_PER_RUN = 5;
/** Queries one reminder can spend: reserve, email budget (2 claims, and a release if the second fails), putting the reservation back, and the send's own bookkeeping. */
const QUERIES_PER_REMINDER = 7;

/**
 * Once, and only once, nudges an email endpoint's owner whose confirmation went unanswered for three
 * days while real submissions wait. A third of endpoints were sitting unconfirmed, some with genuine
 * messages, usually because the one confirmation went to spam. Safe by construction: it only reaches
 * addresses we've already emailed, never twice (`reminded_at`), and inside the system-email budget and
 * the inbox's daily allowance of confirmation emails.
 */
export async function sendConfirmationReminders(outerEnv: Env, now = Date.now(), budget = withQueryBudget(outerEnv, getLimits(outerEnv).queriesPerInvocation)): Promise<number> {
  if (!budget.has(1 + QUERIES_PER_REMINDER)) return 0;
  const env = budget.env;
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
    .bind(now - REMIND_WITHIN_MS, now - REMIND_AFTER_MS, 25, `%://${new URL(env.APP_URL).hostname}%`)
    .all<{ id: string; email: string; tokenHash: string | null; inbox: string | null; sentAt: number; waiting: number; referrers: string | null; locale: string | null }>();

  const db = getDb(env);
  let sent = 0;
  for (const row of results) {
    if (sent >= REMINDERS_PER_RUN) break;
    // Endpoints made before throwaway and reserved domains were refused still exist; never remind them.
    if (disposableDomain(row.email) || undeliverableDomain(row.email) || ownDomain(row.email, env.APP_URL)) continue;
    const site = realWebsite(row.referrers, new URL(env.APP_URL).hostname);
    if (!site) continue;
    if (!budget.has(QUERIES_PER_REMINDER)) break;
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
    if (!reserved) continue;
    // Today's confirmations for this inbox may be used up while the system budget isn't: put the
    // reservation back, so the reminder is still due another day, and try the next.
    if (!(await claimConfirmationEmail(env.DB, getLimits(env), row.inbox ?? inboxKey(row.email), now))) {
      await db
        .update(emailAddresses)
        .set({ tokenHash: row.tokenHash, tokenSentAt: row.sentAt, remindedAt: null })
        .where(and(eq(emailAddresses.id, row.id), eq(emailAddresses.tokenHash, tokenHash)));
      continue;
    }
    const result = await sendSystemEmail(env, {
      to: [row.email],
      ...zeroSignupReminderEmail({
        email: row.email,
        site,
        waiting: row.waiting,
        confirmUrl: urls.confirmForm(env.APP_URL, token),
        firstSentAt: row.sentAt,
        locale: isLocale(row.locale) ? row.locale : undefined,
        languageUrl: await languageUrl(env, row.email),
      }),
      headers: await unsubscribeHeaders(env, "confirmation", row.id),
      idempotencyKey: `remind:${row.id}`,
    });
    if (result.ok) sent++;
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

/**
 * Sends the one-off confirmation email, at most once per 24 hours per address, and within the inbox's
 * daily allowance across all its aliases.
 */
export async function sendOwnerConfirmation(env: Env, form: FormRow, referrer: string | null, now = Date.now()): Promise<boolean> {
  const db = getDb(env);
  // Never email our own domain on a submitter's say-so (endpoints made before that was refused still exist).
  if (ownDomain(form.ownerEmail, env.APP_URL)) return false;
  const address = await unclaimedAddress(db, form.ownerEmail!);
  if (!address || address.verifiedAt) return false;
  // A hard bounce means nothing we send there arrives: don't spend a confirmation (or the cooldown) on it.
  if (await isSuppressed(env.DB, address.email)) return false;
  // "Not me" on any alias of this inbox means no more email to any of them.
  const inbox = formInbox(form);
  if (inbox && (await inboxStanding(env, inbox)).declined) return false;

  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  // Conditional update: concurrent submissions can't both send a confirmation.
  const reserved = await db
    .update(emailAddresses)
    .set({ tokenHash, tokenSentAt: now })
    .where(and(eq(emailAddresses.id, address.id), or(isNull(emailAddresses.tokenSentAt), lt(emailAddresses.tokenSentAt, now - CONFIRM_COOLDOWN_MS))))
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

  const waiting = await db
    .select({ n: count() })
    .from(submissions)
    .where(and(eq(submissions.formId, form.id), eq(submissions.status, "ok")))
    .get();
  const result = await sendSystemEmail(env, {
    to: [address.email],
    ...zeroSignupConfirmEmail({
      email: address.email,
      site: parseHttpUrl(referrer)?.hostname ?? null,
      waiting: Math.max(waiting?.n ?? 0, 1),
      confirmUrl: urls.confirmForm(env.APP_URL, token),
      formEndpoint: `${env.APP_URL}/f/${form.id}`,
      locale: form.settings.locale,
      languageUrl: await languageUrl(env, address.email),
    }),
    headers: await unsubscribeHeaders(env, "confirmation", address.id),
    idempotencyKey: `confirm:${tokenHash}`,
  });
  return result.ok;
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
export async function dispatchStored(env: Env, form: FormRow, submissionId: string, referrer: string | null) {
  if (form.status === "active") {
    if (form.settings.aiSpamScoring && env.AI) {
      const submission = await getDb(env).select().from(submissions).where(eq(submissions.id, submissionId)).get();
      // Spam caught here is never delivered.
      if (submission && (await applyAiSpamCheck(env, submission, form))) return;
    }
    if (form.settings.notifyMode !== "off") await deliverSubmission(env, submissionId);
  } else if (form.status === "pending_confirmation" && form.ownerEmail) {
    await sendOwnerConfirmation(env, form, referrer);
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

export async function confirmZeroSignup(env: Env, token: string, now = Date.now()) {
  const db = getDb(env);
  const address = await findByToken(db, token, now);
  if (!address || address.userId !== null) return null;
  // Endpoints made before throwaway and reserved domains were refused still exist. Anyone can read a
  // throwaway inbox, so confirming one proves nothing.
  if (disposableDomain(address.email) || undeliverableDomain(address.email)) return null;

  const pending = await db
    .select({ id: forms.id })
    .from(forms)
    .where(and(isNull(forms.userId), eq(forms.ownerEmail, address.email), eq(forms.status, "pending_confirmation")))
    .all();
  const formIds = pending.map((f) => f.id);

  await runBatch(db, [
    db.update(emailAddresses).set({ verifiedAt: now, tokenHash: null, tokenSentAt: null }).where(eq(emailAddresses.id, address.id)),
    ...(formIds.length ? [db.update(forms).set({ status: "active" }).where(inArray(forms.id, formIds)), queueBacklog(db, formIds, now)] : []),
    ...(await emailChannelStatements(env, db, formIds, address)),
  ]);
  return { email: address.email, formIds };
}

export async function declineZeroSignup(env: Env, token: string, now = Date.now()) {
  const address = await findByToken(getDb(env), token, now);
  if (!address || address.userId !== null) return null;
  return declineAddress(env, address);
}

/**
 * "Not me" for a no-account address: its forms are disabled for good, and what waited for it is deleted.
 * Only for an address nobody has confirmed or claimed; callers check.
 */
export async function declineAddress(env: Env, address: { id: string; email: string }) {
  const db = getDb(env);
  const owned = and(isNull(forms.userId), eq(forms.ownerEmail, address.email));
  const formIds = (await db.select({ id: forms.id }).from(forms).where(owned).all()).map((f) => f.id);
  const withFiles = await submissionsWithFiles(db, formIds);
  await runBatch(db, [
    db.update(emailAddresses).set({ tokenHash: null, tokenSentAt: null }).where(eq(emailAddresses.id, address.id)),
    ...(formIds.length
      ? [
          db.update(forms).set({ status: "disabled", flaggedReason: DECLINED_REASON }).where(inArray(forms.id, formIds)),
          db.delete(submissions).where(inArray(submissions.formId, formIds)),
        ]
      : []),
  ]);
  await deleteSubmissionFiles(env, withFiles);
  return { email: address.email, formIds };
}

/**
 * Moves unclaimed forms into the user's account for every address they've proven they own: the
 * verified email they signed in with, and any address they've verified in Email settings. Forms sent
 * to other spellings of the same inbox count too (a `+tag`, and for Gmail dots and googlemail.com; see
 * ownedInbox). Proving ownership is what confirming would have done,
 * so pending forms activate and a previous "Not me" is undone. Forms an admin disabled stay disabled.
 * Returns the claimed forms, and those that just opened, whose waiting messages need delivering.
 */
export async function claimFormsForUser(env: Env, user: SessionUser): Promise<{ formIds: string[]; reopened: string[] }> {
  const verified = await getDb(env)
    .select({ email: emailAddresses.email })
    .from(emailAddresses)
    .where(and(eq(emailAddresses.userId, user.id), isNotNull(emailAddresses.verifiedAt)))
    .all();
  const owned = [...(user.emailVerified ? [user.email] : []), ...verified.map((a) => a.email)];
  return claimFormsForAddresses(env, user.id, owned);
}

/** The claiming itself, for addresses `userId` is known to own (signed in with, or verified). */
export async function claimFormsForAddresses(env: Env, userId: string, owned: string[]): Promise<{ formIds: string[]; reopened: string[] }> {
  const none = { formIds: [], reopened: [] };
  // Owning a throwaway or reserved-domain address proves nothing, so it never claims or opens a form.
  const emails = [...new Set(owned.map((e) => e.trim().toLowerCase()))].filter((e) => !disposableDomain(e) && !undeliverableDomain(e));
  if (emails.length === 0) return none;
  const db = getDb(env);

  // Every spelling of an inbox the user is sure to own (dots and googlemail.com for Gmail, +tags), by the
  // stored inbox key; and by address too, for forms whose key isn't filled in.
  const inboxes = [...new Set(emails.map(ownedInbox).filter((k): k is string => k !== null))];
  const matches = emails.flatMap((email) => {
    const variants = plusVariantsPattern(email);
    return [eq(forms.ownerEmail, email), ...(variants ? [sql`${forms.ownerEmail} LIKE ${variants} ESCAPE '!'`] : [])];
  });
  const candidates = await db
    .select()
    .from(forms)
    .where(and(isNull(forms.userId), or(...matches, ...(inboxes.length ? [inArray(forms.ownerInbox, inboxes)] : []))))
    .all();
  // The LIKE only narrows the query; this decides.
  const unclaimed = candidates.filter(
    (f) => f.ownerEmail && ((f.ownerInbox !== null && inboxes.includes(f.ownerInbox)) || emails.some((email) => reachesInboxOf(f.ownerEmail!, email))),
  );
  if (unclaimed.length === 0) return none;

  const now = Date.now();
  const statements: BatchItem[] = [];
  const reopened: string[] = [];
  const byAddress = new Map<string, FormRow[]>();
  for (const form of unclaimed) byAddress.set(form.ownerEmail!, [...(byAddress.get(form.ownerEmail!) ?? []), form]);

  for (const [address, group] of byAddress) {
    const [nullAddress, userAddress] = await Promise.all([
      unclaimedAddress(db, address),
      db
        .select()
        .from(emailAddresses)
        .where(and(eq(emailAddresses.userId, userId), eq(emailAddresses.email, address)))
        .get(),
    ]);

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
          .set({ userId, status: reopen ? "active" : form.status, flaggedReason: declined ? null : form.flaggedReason })
          .where(eq(forms.id, form.id)),
      );
    }

    const replace = userAddress && nullAddress ? nullAddress.id : undefined;
    // Channel statements must be built before the old address is deleted.
    statements.push(...(await emailChannelStatements(env, db, group.map((f) => f.id), { id: addressId, email: address }, replace)));
    if (replace) statements.push(db.delete(emailAddresses).where(eq(emailAddresses.id, replace)));
  }

  if (reopened.length) statements.push(queueBacklog(db, reopened, now));
  await runBatch(db, statements);
  return { formIds: unclaimed.map((f) => f.id), reopened };
}
