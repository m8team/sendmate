import type { Locale } from "@sendm8/shared/i18n";
import { retryDelayMinutes, type Delivery, type Limits } from "@sendm8/shared";
import { languageUrl } from "../lib/language-link";
import { and, eq, isNull } from "drizzle-orm";
import { getLimits } from "../config";
import { getDb, type Db, type FormRow, type SubmissionRow } from "../db/client";
import { channels, emailAddresses, forms, submissions, userSettings } from "../db/schema";
import { drivers, isExternalChannel, toNotification } from "../channels";
import { shownFields, type NotificationFile } from "../channels/types";
import { signedFileLinks } from "../files/storage";
import type { ChannelResult } from "../channels/http";
import { claimSystemEmail } from "../email/budget";
import { byokUsable, sendByokEmail, sendSystemEmail, type OutgoingEmail } from "../email/sender";
import { notificationEmail } from "../email/templates";
import { inboxKey, ownDomain, undeliverableDomain } from "../lib/email-address";
import { decryptJson } from "../lib/secrets";
import { formEmailsUrl } from "../lib/unsubscribe-link";
import { urls } from "../lib/urls";
import { verdictUrl } from "../lib/verdict-link";
import { captureError } from "../ops/errors";
import { countGivenUp, givenUpReason } from "../ops/given-up";
import { applyAiSpamCheck } from "./ai-spam";
import { claimInviteDue } from "./claim-invite";
import { hasDefaultName, messageSite } from "./message-site";

export type ChannelRow = typeof channels.$inferSelect;
type AddressRow = typeof emailAddresses.$inferSelect;
type SettingsRow = typeof userSettings.$inferSelect;

export interface EmailChannelConfig {
  emailAddressId: string;
}

/** At most 64 characters before the @ (RFC 5321): Resend refuses the whole email over a longer one, as To or Reply-To. */
const EMAIL_PATTERN = /^[^\s@<>()",;]{1,64}@[^\s@<>()",;]+\.[^\s@<>()",;]+$/;
export const isEmail = (value: string | undefined): value is string => Boolean(value && value.length <= 254 && EMAIL_PATTERN.test(value));

/**
 * How far ahead a delivery is queued for the retry cron when someone is about to attempt it themselves. By
 * then they've finished, which clears it, or been stopped: work a request hands to waitUntil gets 30
 * seconds after the response, and a cron run 15 minutes. So the cron never delivers alongside them, and
 * still delivers what they didn't.
 */
export const DELIVERY_LEASE_MS = 15 * 60_000;

export function nextDigestAt(now: number, limits: Limits): number {
  const d = new Date(now);
  const at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), limits.digestHourUtc);
  return at > now ? at : at + 86_400_000;
}

interface DeliveryInput {
  env: Env;
  db: Db;
  limits: Limits;
  now: number;
  form: FormRow;
  submission: SubmissionRow;
  addresses: AddressRow[];
  settings: SettingsRow | undefined;
  files: NotificationFile[];
}

/**
 * Whether a reply to a notification reaches the visitor, to say so in it. Not when the address is the owner's own
 * (they're testing their form), one nobody can have, or one with invisible characters that could disguise it.
 */
function reachesVisitor(env: Env, address: string, own: (string | null)[]): boolean {
  if (undeliverableDomain(address) || ownDomain(address, env.APP_URL) || /\p{C}/u.test(address)) return false;
  const inbox = inboxKey(address);
  return !own.some((o) => o && inboxKey(o) === inbox);
}

export function buildNotification(
  env: Env,
  form: FormRow,
  submission: Pick<SubmissionRow, "id" | "data" | "meta" | "createdAt">,
  isTest = false,
  files: NotificationFile[] = [],
  extra: {
    /** The owner's language page, for forms outside an account. */
    languagePage?: string;
    /** The language an account holder picked in the dashboard. */
    accountLocale?: Locale | null;
    /** The page that moves the message to spam, for a real (not test) notification. */
    spamUrl?: string;
    /** For a form with no account: the page that turns its emails off and back on. */
    stopFormUrl?: string;
    /** For a form with no account, once: what signing in adds (pipeline/claim-invite.ts). */
    claimInvite?: { limit: number; accountLimit: number };
    /** The recipient's address and any others in their account: a message from one of these isn't a visitor's. */
    ownAddresses?: string[];
  } = {},
): OutgoingEmail {
  const replyTo = submission.meta.special._replyto ?? (typeof submission.data.email === "string" ? submission.data.email : undefined);
  // Forms in an account follow the dashboard's language; the others, the language their form was given.
  const locale = form.userId ? (extra.accountLocale ?? undefined) : form.settings.locale;
  const rendered = notificationEmail({
    formName: form.name,
    unnamed: hasDefaultName(form) ? { site: messageSite(form, submission.meta, env.APP_URL) } : undefined,
    replyTo: !isTest && isEmail(replyTo) && reachesVisitor(env, replyTo, [form.ownerEmail, ...(extra.ownAddresses ?? [])]) ? replyTo : null,
    subject: submission.meta.special._subject,
    data: shownFields(submission.data, isEmail(replyTo) ? replyTo : null),
    submittedAt: submission.createdAt,
    referrer: submission.meta.referrer,
    submissionUrl: urls.submission(env.APP_URL, form.id, submission.id),
    settingsUrl: urls.formNotifications(env.APP_URL, form.id),
    reportUrl: urls.report(env.APP_URL, form.id, locale),
    isTest,
    files,
    unclaimedEmail: form.userId ? undefined : (form.ownerEmail ?? undefined),
    locale,
    languageUrl: extra.languagePage,
    spamUrl: extra.spamUrl,
    stopFormUrl: extra.stopFormUrl,
    claimInvite: extra.claimInvite,
  });
  return {
    to: [],
    ...rendered,
    ...(isEmail(replyTo) && { replyTo }),
    // Subjects repeat from one visitor to the next. A different reference on each keeps Gmail from filing them
    // as one conversation, where a reply would go to whoever wrote last (Resend's documented use of this header).
    headers: { "X-Entity-Ref-ID": submission.id },
  };
}

/** Marks a user's BYOK key as rejected so the dashboard can prompt them to fix it. */
export async function flagByokKey(db: Db, userId: string, error: string) {
  await db.update(userSettings).set({ resendKeyError: error, resendVerifiedAt: null }).where(eq(userSettings.userId, userId));
}

function fromChannelResult(channelId: string, result: ChannelResult, attempts: number, limits: Limits, now: number): Delivery {
  if (result.ok) return { channelId, status: "sent", attempts, at: now };
  const exhausted = !result.retryable || attempts >= limits.maxDeliveryAttempts;
  return { channelId, status: exhausted ? "skipped" : "failed", attempts, error: result.error, at: now };
}

async function deliverEmail(input: DeliveryInput, channel: ChannelRow, attempts: number): Promise<Delivery> {
  const { env, db, limits, now, form, submission, addresses, settings } = input;
  const config = await decryptJson<EmailChannelConfig>(env, channel.configEnc);
  const recipient = addresses.find((a) => a.id === config.emailAddressId);

  if (!recipient) return { channelId: channel.id, status: "skipped", attempts, error: "recipient_removed", at: now };
  if (!recipient.verifiedAt) return { channelId: channel.id, status: "skipped", attempts, error: "recipient_unverified", at: now };
  if (form.settings.notifyMode === "digest") return { channelId: channel.id, status: "digest", attempts, at: now };

  // _cc only reaches addresses this user has already verified.
  const verified = new Set(addresses.filter((a) => a.verifiedAt).map((a) => a.email));
  const cc = (submission.meta.special._cc ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e && e !== recipient.email && verified.has(e));

  const spamUrl = await verdictUrl(env, "spam", submission.id, now);
  const extra = form.userId
    ? { accountLocale: settings?.locale, spamUrl }
    : { languagePage: await languageUrl(env, recipient.email), spamUrl, stopFormUrl: await formEmailsUrl(env, channel.id) };
  const ownAddresses = addresses.map((a) => a.email);
  const compose = (claimInvite?: { limit: number; accountLimit: number }): OutgoingEmail => ({
    ...buildNotification(env, form, submission, false, input.files, { ...extra, claimInvite, ownAddresses }),
    to: [recipient.email],
    ...(cc.length && { cc }),
    idempotencyKey: `notify:${submission.id}:${channel.id}`,
  });
  const message = compose();

  if (byokUsable(settings)) {
    const result = await sendByokEmail(env, settings, message);
    if (!result.ok && result.keyRejected) {
      await flagByokKey(db, form.userId!, result.error);
      return { channelId: channel.id, status: "digest", attempts, error: "byok_key_rejected", at: now };
    }
    return fromChannelResult(channel.id, result, attempts, limits, now);
  }

  // Unclaimed zero-signup forms are capped per form, since there's no account to cap.
  if (!(await claimSystemEmail(env.DB, limits, "instant", form.userId ?? `form:${form.id}`, now))) {
    return { channelId: channel.id, status: "digest", attempts, error: "instant_limit_reached", at: now };
  }
  const invite = await claimInviteDue(env, form, submission, now);
  const outgoing = invite ? compose({ limit: limits.submissionsPerUnclaimedFormPerMonth, accountLimit: limits.submissionsPerFormPerMonth }) : message;
  return fromChannelResult(channel.id, await sendSystemEmail(env, outgoing), attempts, limits, now);
}

async function deliverToChannel(input: DeliveryInput, channel: ChannelRow, attempts: number): Promise<Delivery> {
  try {
    switch (channel.type) {
      case "email":
        return await deliverEmail(input, channel, attempts);
      default: {
        if (!isExternalChannel(channel.type)) {
          return { channelId: channel.id, status: "skipped", attempts, error: "channel_type_unsupported", at: input.now };
        }
        // Chat and webhook channels cost nothing to send, so they're always instant and unlimited.
        const config = await decryptJson(input.env, channel.configEnc);
        const notification = toNotification(input.env, input.form, input.submission, false, input.files);
        // Chat titles name the website instead of a name nobody chose. Webhook payloads keep to the form's name.
        if (hasDefaultName(input.form)) notification.site = messageSite(input.form, input.submission.meta, input.env.APP_URL);
        const result = await drivers[channel.type].send(config, notification, { env: input.env });
        return fromChannelResult(channel.id, result, attempts, input.limits, input.now);
      }
    }
  } catch (error) {
    await captureError(input.env, error, { where: "delivery", channelType: channel.type, submissionId: input.submission.id });
    const exhausted = attempts >= input.limits.maxDeliveryAttempts;
    return { channelId: channel.id, status: exhausted ? "skipped" : "failed", attempts, error: `internal: ${String(error).slice(0, 200)}`, at: input.now };
  }
}

/**
 * Whether a message reached delivery without the AI check its first dispatch runs: that dispatch was cut
 * off, or the confirmation backlog ran out of queries before reaching it. Not once anything was attempted
 * (a retry), the model has scored it, or the owner has said what it is.
 */
export function missedAiCheck(env: Pick<Env, "AI">, submission: Pick<SubmissionRow, "deliveries" | "meta">, form: Pick<FormRow, "settings">): boolean {
  return (
    Boolean(env.AI && form.settings.aiSpamScoring) &&
    submission.deliveries.length === 0 &&
    !submission.meta.ownerVerdict &&
    !submission.meta.spamReasons.some((reason) => reason.startsWith("ai:"))
  );
}

/**
 * Fans a stored submission out to its form's channels, then records the outcome in one write.
 * Safe to call repeatedly (retries): channels already sent/digested/skipped are left alone.
 * With `screen`, a message that missed its AI check (missedAiCheck) gets it first, and isn't delivered if it's spam.
 */
export async function deliverSubmission(env: Env, submissionId: string, now = Date.now(), { screen = false } = {}): Promise<void> {
  const db = getDb(env);
  const limits = getLimits(env);

  const row = await db
    .select({ submission: submissions, form: forms })
    .from(submissions)
    .innerJoin(forms, eq(forms.id, submissions.formId))
    .where(eq(submissions.id, submissionId))
    .get();
  if (!row) return;
  const { submission, form } = row;

  const owned = Boolean(form.userId || form.ownerEmail);
  const deliverable = submission.status === "ok" && form.status === "active" && owned && form.settings.notifyMode !== "off";
  if (!deliverable) {
    if (submission.retryAt !== null) await db.update(submissions).set({ retryAt: null }).where(eq(submissions.id, submission.id));
    return;
  }
  // Binning it also takes it off the retry queue.
  if (screen && missedAiCheck(env, submission, form) && (await applyAiSpamCheck(env, submission, form))) return;

  const [channelRows, addresses, settingsRows] = await db.batch([
    db.select().from(channels).where(and(eq(channels.formId, form.id), eq(channels.enabled, true))),
    form.userId
      ? db.select().from(emailAddresses).where(eq(emailAddresses.userId, form.userId))
      : db
          .select()
          .from(emailAddresses)
          .where(and(isNull(emailAddresses.userId), eq(emailAddresses.email, form.ownerEmail!))),
    db.select().from(userSettings).where(eq(userSettings.userId, form.userId ?? "")),
  ]);
  if (channelRows.length === 0) {
    if (submission.retryAt !== null) await db.update(submissions).set({ retryAt: null }).where(eq(submissions.id, submission.id));
    return;
  }

  const files = await signedFileLinks(env, submission, now);
  const input: DeliveryInput = { env, db, limits, now, form, submission, addresses, settings: settingsRows[0], files };
  const previous = new Map(submission.deliveries.map((d) => [d.channelId, d]));

  const results = await Promise.all(
    channelRows.map((channel) => {
      const prior = previous.get(channel.id);
      if (prior && prior.status !== "failed") return prior;
      return deliverToChannel(input, channel, (prior?.attempts ?? 0) + 1);
    }),
  );

  // Keep history for channels that have since been removed or disabled.
  const current = new Set(channelRows.map((c) => c.id));
  const deliveries = [...results, ...submission.deliveries.filter((d) => !current.has(d.channelId))];

  const failed = results.filter((d) => d.status === "failed");
  const retryAt = failed.length ? now + retryDelayMinutes(Math.max(...failed.map((d) => d.attempts))) * 60_000 : null;
  const wantsDigest = results.some((d) => d.status === "digest");
  const digestAt = wantsDigest ? (submission.digestAt ?? nextDigestAt(now, limits)) : null;

  await db.update(submissions).set({ deliveries, retryAt, digestAt }).where(eq(submissions.id, submission.id));

  // Tell the operator (hourly, as one alert) about what was given up just now and the owner won't hear of.
  const ownSender = !byokUsable(input.settings);
  const givenUp = results.flatMap((d, i) => {
    if (d.status !== "skipped" || d === previous.get(d.channelId)) return [];
    return givenUpReason(d.error, ownSender && channelRows[i]!.type === "email") ?? [];
  });
  await countGivenUp(env, givenUp, now);
}

