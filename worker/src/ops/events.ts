import { waitUntil } from "cloudflare:workers";
import { count, isNull, min } from "drizzle-orm";
import { ADMIN_NEW_FORMS_LAST_HOUR, ADMIN_PAGES, adminFormPath, type HeardFrom } from "@sendm8/shared";
import type { FormRow } from "../db/client";
import { getDb } from "../db/client";
import { abuseReports, user } from "../db/schema";
import { maskEmail, notifyOps, notifyOpsLater, plain, type AlertEnv } from "./alerts";

/** The alerts sendm8 posts about what's happening on the instance. Each sends after the response. */

/** Sign-ups include the running total of accounts, which costs a read, so the whole alert is built in the background. */
export function alertSignup(env: AlertEnv, created: { name: string; email: string }) {
  if (!env.ALERT_WEBHOOK_URL) return;
  waitUntil(signupAlert(env, created));
}

export async function signupAlert(env: AlertEnv, created: { name: string; email: string }) {
  const total = await getDb(env)
    .select({ n: count() })
    .from(user)
    .get()
    .catch(() => undefined);
  return notifyOps(env, {
    kind: "signup",
    title: "New sign-up",
    fields: [
      { name: "Name", value: plain(created.name || "—", 100) },
      { name: "Email", value: maskEmail(created.email) },
      ...(total ? [{ name: "Accounts", value: total.n.toLocaleString("en-GB") }] : []),
    ],
    path: ADMIN_PAGES.users,
  });
}

const HEARD_FROM_LABELS: Record<HeardFrom, string> = {
  search: "Search engine",
  ai_assistant: "AI assistant",
  ai_builder: "AI site or app builder",
  github: "GitHub",
  social: "Social media",
  friend: "A friend or colleague",
  article: "A blog post or article",
  other: "Something else",
};

/** "How did you hear about sendm8?" answered: the most useful thing to learn about a new user. */
export function alertHeardFrom(env: AlertEnv, user: { name: string }, source: HeardFrom, detail: string | null) {
  notifyOpsLater(env, {
    kind: "heard_from",
    title: `${plain(user.name || "Someone", 60)} found sendm8 via ${HEARD_FROM_LABELS[source].toLowerCase()}`,
    ...(detail && { description: `“${plain(detail, 200)}”` }),
    path: `${ADMIN_PAGES.overview}#office-growth`,
  });
}

export function alertFormCreated(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "ownerEmail">, via: { ownerEmail: string | null; endpoint: "dashboard" | "email"; site?: string | null }) {
  const zeroSignup = via.endpoint === "email";
  notifyOpsLater(env, {
    kind: "form_created",
    title: zeroSignup ? "New email endpoint form (waiting for confirmation)" : "New form",
    fields: [
      // Zero-signup form names contain the address, so they're not repeated here.
      { name: "Form", value: zeroSignup ? form.id : `${plain(form.name, 100)} (${form.id})` },
      { name: "Owner", value: maskEmail(via.ownerEmail) },
      ...(via.site ? [{ name: "Site", value: plain(via.site, 100) }] : []),
    ],
    path: adminFormPath(form.id),
  });
}

export function alertFormFlagged(env: AlertEnv, form: Pick<FormRow, "id" | "name">, reporters: number, reason: string) {
  notifyOpsLater(env, {
    kind: "form_flagged",
    title: "Form flagged by abuse reports",
    description: "Its submissions are held until an admin reviews it.",
    fields: [
      { name: "Form", value: `${plain(form.name, 100)} (${form.id})` },
      { name: "Reporters", value: String(reporters) },
      { name: "Latest reason", value: reason },
    ],
    path: ADMIN_PAGES.reports,
    dedupeKey: form.id,
  });
}

/**
 * Every report, not only the ones that flag a form: a form's own owner reporting the spam it brings
 * them never reaches three reporters, and three of those sat unseen for two weeks (Dec 2026).
 * Once per form per day, so a wave of reports about one form is one alert.
 */
export function alertAbuseReport(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "userId">, report: { reason: string; details: string | null }) {
  notifyOpsLater(env, {
    kind: "abuse_report",
    title: "New abuse report",
    fields: [
      // Forms outside an account are named after their owner's address, so only the id is shown.
      { name: "Form", value: form.userId ? `${plain(form.name, 100)} (${form.id})` : form.id },
      { name: "Reason", value: report.reason },
      ...(report.details ? [{ name: "Details", value: plain(report.details, 300) }] : []),
    ],
    path: ADMIN_PAGES.reports,
    dedupeKey: form.id,
    dedupeWindow: "day",
  });
}

/** Reports open longer than this are worth a reminder. */
export const REPORT_REMINDER_AFTER_MS = 86_400_000;

/**
 * A daily reminder while reports wait for a person, so they aren't left until someone happens to open
 * the admin page. Costs one read, plus the alert's own counters when there's something to say.
 */
export async function alertReportsWaiting(env: AlertEnv, now = Date.now()): Promise<boolean> {
  const open = await getDb(env)
    .select({ n: count(), oldest: min(abuseReports.createdAt) })
    .from(abuseReports)
    .where(isNull(abuseReports.resolvedAt))
    .get();
  if (!open?.n || open.oldest === null || now - open.oldest < REPORT_REMINDER_AFTER_MS) return false;
  const days = Math.floor((now - open.oldest) / 86_400_000);
  return notifyOps(
    env,
    {
      kind: "reports_waiting",
      title: open.n === 1 ? "An abuse report is waiting for review" : `${open.n} abuse reports are waiting for review`,
      fields: [{ name: "Oldest", value: days === 1 ? "1 day ago" : `${days} days ago` }],
      path: ADMIN_PAGES.reports,
      dedupeKey: "open",
      dedupeWindow: "day",
    },
    now,
  );
}

/** Once per form per day: a phishing form can hold hundreds of submissions. */
export function alertSubmissionHeld(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "userId">, reasons: string[]) {
  const why = reasons.find((r) => r.startsWith("sensitive_field:"));
  notifyOpsLater(env, {
    kind: "submission_held",
    title: "Submission held for review",
    description: why
      ? `It asks for \`${plain(why.slice("sensitive_field:".length), 60)}\`, which phishing forms collect. Nothing was delivered.`
      : "The form is flagged, so nothing was delivered.",
    fields: [{ name: "Form", value: form.userId ? `${plain(form.name, 100)} (${form.id})` : form.id }],
    path: adminFormPath(form.id),
    dedupeKey: form.id,
  });
}

/** Once an hour: every notification from the shared sender fails until the key or domain is fixed. */
export function systemEmailFailingAlert(error: string) {
  return {
    kind: "system_email_failing" as const,
    title: "Resend rejected sendm8's own API key",
    description: "Notification, digest and verification emails from the shared sender are failing. Check RESEND_API_KEY and that the sending domain is still verified in Resend.",
    fields: [{ name: "Resend said", value: plain(error, 300) }],
    dedupeKey: "resend",
    dedupeWindow: "hour" as const,
  };
}

/** A no-account form is close to (or at) its monthly cap: a good moment to reach out to its owner. */
export function alertFormNearLimit(env: AlertEnv, form: Pick<FormRow, "id" | "ownerEmail">, usage: { used: number; limit: number; level: 80 | 100; site: string | null }) {
  notifyOpsLater(env, {
    kind: "form_near_limit",
    title: usage.level === 100 ? "No-account form hit its monthly limit" : "No-account form nearing its monthly limit",
    description: "Its owner has been emailed to sign in. A personal note could help.",
    fields: [
      { name: "Form", value: form.id },
      { name: "Owner", value: maskEmail(form.ownerEmail) },
      { name: "Used", value: `${usage.used} of ${usage.limit}` },
      ...(usage.site ? [{ name: "Site", value: plain(usage.site, 100) }] : []),
    ],
    dedupeKey: `${form.id}:${usage.level}`,
    dedupeWindow: "day",
  });
}

/** An address bounced or complained, so we've stopped emailing it. If it's a real person, reach them another way. */
export function alertEmailSuppressed(env: AlertEnv, address: string, reason: "bounce" | "complaint", detail: string | null) {
  notifyOpsLater(env, {
    kind: "email_suppressed",
    title: reason === "bounce" ? "An address bounced" : "Someone marked our email as spam",
    description: "We've stopped emailing it. If it belongs to a real user, reach them another way.",
    fields: [
      { name: "Address", value: maskEmail(address) },
      ...(detail ? [{ name: "Why", value: plain(detail, 200) }] : []),
    ],
    dedupeKey: address.toLowerCase(),
    dedupeWindow: "day",
  });
}

const utcHour = (hour: string) => `${hour.replace("T", " ")}:00 UTC`;
const nextHour = (hour: string) => new Date(Date.parse(`${hour}:00:00Z`) + 3600_000).toISOString().slice(11, 16) + " UTC";

/**
 * Half this hour's allowance of new no-account endpoints is used. Normal traffic is a handful an hour,
 * so this is the early sign of a flood (Dec 2026), before new endpoints pause. Sent by the one request
 * whose count reached halfway, so once an hour; the dedupe key is a second guard.
 */
export function alertNewFormsSurge(env: AlertEnv, opened: number, limit: number, hour: string) {
  notifyOpsLater(env, {
    kind: "new_forms_surge",
    title: "Surge of new email endpoints this hour",
    description: `${opened} new no-account forms were opened in the hour from ${utcHour(hour)}, far more than usual. New ones pause for the rest of the hour at ${limit}. Check the newest forms for one inbox, site or pattern behind them.`,
    fields: [
      { name: "Opened this hour", value: String(opened) },
      { name: "Pauses at", value: String(limit) },
    ],
    path: ADMIN_NEW_FORMS_LAST_HOUR,
    dedupeKey: hour,
  });
}

/**
 * Once per hour it happens: so many new no-account endpoints opened this hour that new ones are refused
 * until the next. Normal traffic is a handful an hour, so this is almost always someone using sendm8 to
 * send confirmation emails to people who didn't ask for them (as in Dec 2026).
 */
export function alertNewFormsPaused(env: AlertEnv, limit: number, hour: string) {
  notifyOpsLater(env, {
    kind: "new_forms_paused",
    title: "New email endpoints paused for the rest of the hour",
    description: `${limit} new no-account forms were opened in the hour from ${utcHour(hour)}, the most allowed. New ones are refused until ${nextHour(hour)}; existing forms and forms in accounts are unaffected. Check the newest forms for one inbox, site or pattern behind them.`,
    fields: [
      { name: "Hour", value: utcHour(hour) },
      { name: "Cap", value: String(limit) },
      { name: "Resumes", value: nextHour(hour) },
    ],
    path: ADMIN_NEW_FORMS_LAST_HOUR,
    dedupeKey: hour,
  });
}
