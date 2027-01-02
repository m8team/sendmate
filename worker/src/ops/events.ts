import { waitUntil } from "cloudflare:workers";
import { count, isNull, min } from "drizzle-orm";
import { ADMIN_NEW_FORMS_LAST_HOUR, ADMIN_PAGES, adminFormPath, type HeardFrom } from "@sendm8/shared";
import type { FormRow } from "../db/client";
import { getDb } from "../db/client";
import { abuseReports, user } from "../db/schema";
import { CARD_DETAILS } from "../pipeline/card-details";
import { PHISHING_LURE } from "../pipeline/phishing-lure";
import { WALLET_ADDRESS } from "../pipeline/wallet-address";
import { SAME_TEXT } from "../pipeline/same-text";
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
  ai_tool: "An AI tool",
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

export function alertFormCreated(
  env: AlertEnv,
  form: Pick<FormRow, "id" | "name" | "ownerEmail" | "kind">,
  via: { ownerEmail: string | null; endpoint: "dashboard" | "email"; site?: string | null },
) {
  if (form.kind === "list") return alertListCreated(env, form, via);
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

/**
 * A new sign-up list: its own kind, title and look, so the channel never shows a list as a form. A list
 * keeps sign-ups and sends nothing, so the useful facts are its /l/ endpoint, its owner and where its first
 * sign-up came from.
 */
function alertListCreated(env: AlertEnv, list: Pick<FormRow, "id" | "name">, via: { ownerEmail: string | null; endpoint: "dashboard" | "email"; site?: string | null }) {
  const zeroSignup = via.endpoint === "email";
  notifyOpsLater(env, {
    kind: "list_created",
    title: zeroSignup ? "New no-account sign-up list (waiting for confirmation)" : "New sign-up list",
    fields: [
      // A no-account list is named after its owner's address, so only the endpoint is shown.
      { name: "List", value: zeroSignup ? listEndpoint(list.id) : `${plain(list.name, 100)} (${listEndpoint(list.id)})` },
      { name: "Owner", value: maskEmail(via.ownerEmail) },
      ...(via.site ? [{ name: "First sign-up from", value: plain(via.site, 100) }] : []),
    ],
    path: adminFormPath(list.id),
  });
}

const listEndpoint = (id: string) => `/l/${id}`;

/** How an alert names a form or a list: "List" or "Form", then its name (in an account) and id, or its endpoint. */
function subjectField(form: Pick<FormRow, "id" | "name" | "kind"> & { userId?: string | null }, named = true) {
  if (form.kind === "list") {
    return { name: "List", value: named ? `${plain(form.name, 100)} (${listEndpoint(form.id)})` : listEndpoint(form.id) };
  }
  return { name: "Form", value: named ? `${plain(form.name, 100)} (${form.id})` : form.id };
}

export function alertFormFlagged(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "kind">, reporters: number, reason: string) {
  const list = form.kind === "list";
  notifyOpsLater(env, {
    kind: "form_flagged",
    title: list ? "Sign-up list flagged by abuse reports" : "Form flagged by abuse reports",
    description: list ? "It takes no new sign-ups until an admin reviews it." : "Its submissions are held until an admin reviews it.",
    fields: [subjectField(form), { name: "Reporters", value: String(reporters) }, { name: "Latest reason", value: reason }],
    path: ADMIN_PAGES.reports,
    dedupeKey: form.id,
  });
}

/**
 * Every report, not only the ones that flag a form: a form's own owner reporting the spam it brings
 * them never reaches three reporters, and three of those sat unseen for two weeks (Dec 2026).
 * Once per form per day, so a wave of reports about one form is one alert.
 */
export function alertAbuseReport(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "userId" | "kind">, report: { reason: string; details: string | null }) {
  notifyOpsLater(env, {
    kind: "abuse_report",
    title: form.kind === "list" ? "New abuse report about a sign-up list" : "New abuse report",
    fields: [
      // Forms and lists outside an account are named after their owner's address, so only the id is shown.
      subjectField(form, Boolean(form.userId)),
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

/**
 * Once per form per day: a phishing form can hold hundreds of submissions. A text that opens many forms
 * (`sameText`, its hash) is one alert an hour instead, however many forms it opens.
 */
export function alertSubmissionHeld(env: AlertEnv, form: Pick<FormRow, "id" | "name" | "userId">, reasons: string[], sameText: string | null = null) {
  const why = reasons.find((r) => r.startsWith("sensitive_field:"));
  notifyOpsLater(env, {
    kind: "submission_held",
    title: "Submission held for review",
    description: why
      ? `It asks for \`${plain(why.slice("sensitive_field:".length), 60)}\`, which phishing forms collect. Nothing was delivered.`
      : reasons.includes(PHISHING_LURE)
        ? "It reads like phishing: trouble with an account, and a link to verify it. Nothing was delivered. If it's genuine, let it through on the form's page."
        : reasons.includes(WALLET_ADDRESS)
          ? "It has a crypto wallet address in it, which is how scams and ransoms ask to be paid. Nothing was delivered. If it's genuine, let it through on the form's page."
          : reasons.includes(CARD_DETAILS)
            ? "It has a full card number and its security code in it, which phishing pages collect. Nothing was delivered."
            : reasons.includes(SAME_TEXT)
              ? "Several new no-account forms, for different addresses, opened with this text within minutes, so this address wasn't emailed. More like it are held without another alert this hour: the Live page lists new forms. If it's genuine, let it through on the form's page."
              : "The form is flagged, so nothing was delivered.",
    fields: [{ name: "Form", value: form.userId ? `${plain(form.name, 100)} (${form.id})` : form.id }],
    path: adminFormPath(form.id),
    ...(sameText ? { dedupeKey: `${SAME_TEXT}:${sameText}`, dedupeWindow: "hour" as const } : { dedupeKey: form.id }),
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

/**
 * A no-account list is close to (or at) the most people it can hold. At the cap new sign-ups are turned
 * away, the worst thing that can happen to a waitlist, so its owner has been emailed and a personal note
 * could help. Once per list and level a day (the email itself goes at most twice a month).
 */
export function alertListNearCap(env: AlertEnv, list: { id: string; ownerEmail: string }, usage: { people: number; cap: number; level: 80 | 100; site: string | null }) {
  notifyOpsLater(env, {
    kind: "list_near_cap",
    title: usage.level === 100 ? "No-account sign-up list is full" : "No-account sign-up list nearly full",
    description:
      usage.level === 100
        ? "It's turning new sign-ups away. Its owner has been emailed that signing in lifts the cap. A personal note could help."
        : "At the cap it turns new sign-ups away. Its owner has been emailed that signing in lifts the cap. A personal note could help.",
    fields: [
      { name: "List", value: listEndpoint(list.id) },
      { name: "Owner", value: maskEmail(list.ownerEmail) },
      { name: "People", value: `${usage.people} of ${usage.cap}` },
      ...(usage.site ? [{ name: "Site", value: plain(usage.site, 100) }] : []),
    ],
    path: adminFormPath(list.id),
    dedupeKey: `${list.id}:${usage.level}`,
    dedupeWindow: "day",
  });
}

/**
 * A list took a burst of sign-ups (limits.listSurgeSignUps within listSurgeMinutes). Nothing is refused: a
 * launch looks like this, and so does a script filling the list, so the alert carries what tells them
 * apart: how many IP addresses the sign-ups came from, and how many named no page. Once per list an hour.
 */
export function alertListSurge(
  env: AlertEnv,
  list: Pick<FormRow, "id" | "name" | "userId">,
  burst: { signUps: number; minutes: number; people: number; cap: number; networks: number; noPage: number; site: string | null; ownerEmail: string | null },
) {
  notifyOpsLater(env, {
    kind: "list_surge",
    title: "Sign-up list is filling fast",
    description: `${burst.signUps} people signed up in ${burst.minutes < 1 ? "under a minute" : burst.minutes === 1 ? "a minute" : `${burst.minutes} minutes`}. A launch looks like this, and so does a script: few IP addresses behind many sign-ups, or sign-ups that name no page, point to a script. Nothing has been stopped.`,
    fields: [
      // A no-account list is named after its owner's address, so only the endpoint is shown.
      { name: "List", value: list.userId ? `${plain(list.name, 100)} (${listEndpoint(list.id)})` : listEndpoint(list.id) },
      { name: "Owner", value: maskEmail(burst.ownerEmail) },
      { name: "People", value: `${burst.people.toLocaleString("en-GB")} of ${burst.cap.toLocaleString("en-GB")}` },
      { name: "IP addresses", value: `${burst.networks} behind the last ${burst.signUps}` },
      { name: "Named no page", value: `${burst.noPage} of ${burst.signUps}` },
      ...(burst.site ? [{ name: "Mostly from", value: plain(burst.site, 100) }] : []),
    ],
    path: adminFormPath(list.id),
    dedupeKey: list.id,
    dedupeWindow: "hour",
  });
}

/**
 * A list's sign-up form asks for things a waitlist has no use for: password-like fields, which are refused
 * and never kept (`refused`), or one-time codes, security answers, identity or bank details, which are
 * kept for the owner (`watch`). Either can be a phishing page using a list as its drop. Names only: what
 * anyone typed is never in an alert. Once per list a day.
 */
export function alertListFields(
  env: AlertEnv,
  list: Pick<FormRow, "id" | "name" | "userId">,
  found: { refused: string[]; watch: string[]; site: string | null; ownerEmail: string | null },
) {
  notifyOpsLater(env, {
    kind: "list_fields",
    title: "Sign-up list asks for sensitive-looking fields",
    description: found.refused.length
      ? "Its sign-up form sent password-like fields. sendm8 didn't keep them, but a waitlist has no reason to ask: look at the page for phishing."
      : "Its sign-up form sends fields a waitlist rarely needs. They're kept for the owner: look at the page for phishing.",
    fields: [
      { name: "List", value: list.userId ? `${plain(list.name, 100)} (${listEndpoint(list.id)})` : listEndpoint(list.id) },
      { name: "Owner", value: maskEmail(found.ownerEmail) },
      ...(found.refused.length ? [{ name: "Asked for, not kept", value: plain(found.refused.join(", "), 200) }] : []),
      ...(found.watch.length ? [{ name: "Kept", value: plain(found.watch.join(", "), 200) }] : []),
      ...(found.site ? [{ name: "Site", value: plain(found.site, 100) }] : []),
    ],
    path: adminFormPath(list.id),
    dedupeKey: list.id,
    dedupeWindow: "day",
  });
}

/**
 * An address bounced or complained, or Resend won't send to it because it did before, so we've stopped
 * emailing it. If it's a real person, reach them another way.
 */
export function alertEmailSuppressed(env: AlertEnv, address: string, reason: "bounce" | "complaint" | "blocked", detail: string | null) {
  notifyOpsLater(env, {
    kind: "email_suppressed",
    title: { bounce: "An address bounced", complaint: "Someone marked our email as spam", blocked: "Resend blocked an email" }[reason],
    description:
      reason === "blocked"
        ? "The address is on Resend's own suppression list, so the email never left. We've stopped emailing it too. To start again, take it off Resend's list as well as ours."
        : "We've stopped emailing it. If it belongs to a real user, reach them another way.",
    fields: [
      { name: "Address", value: maskEmail(address) },
      ...(detail ? [{ name: "Why", value: plain(detail, 200) }] : []),
    ],
    dedupeKey: address.toLowerCase(),
    dedupeWindow: "day",
  });
}

/**
 * Once a domain a day: its addresses bounced or complained bouncesPerDomainPerDay times today, so new
 * no-account endpoints there are refused until midnight UTC (pipeline/bounce-breaker.ts). The domain is
 * shown whole: it's what to look up, block or leave be, and it names no one.
 */
export function alertDomainBouncing(env: AlertEnv, domain: string, limit: number, day: string) {
  notifyOpsLater(env, {
    kind: "domain_bouncing",
    title: `New email endpoints paused for ${plain(domain, 100)} until midnight UTC`,
    description: `Emails to ${limit} addresses at ${plain(domain, 100)} hard-bounced or were marked as spam today (UTC), the most allowed (bouncesPerDomainPerDay). New no-account forms and lists for addresses there are refused until midnight UTC; its existing endpoints and confirmed forms are unaffected. Someone may be opening endpoints for made-up addresses there: check its newest forms, and block the domain if it keeps up.`,
    fields: [
      { name: "Domain", value: plain(domain, 100) },
      { name: "Bounces today", value: String(limit) },
      { name: "Resumes", value: "00:00 UTC" },
    ],
    path: `${ADMIN_PAGES.live}?view=forms&window=24h&owner=${encodeURIComponent(domain)}`,
    dedupeKey: `${domain}:${day}`,
    dedupeWindow: "day",
  });
}

/**
 * At most once a domain an hour: newFormsPerDomainPerHour of its addresses got a new no-account endpoint
 * within an hour, so the next was refused (pipeline/domain-forms.ts). The domain is shown whole, as above.
 */
export function alertDomainFormsPaused(env: AlertEnv, domain: string, limit: number) {
  notifyOpsLater(env, {
    kind: "domain_forms_paused",
    title: `Too many new email endpoints for ${plain(domain, 100)}`,
    description: `${limit} addresses at ${plain(domain, 100)} got a new no-account form or list within an hour, the most allowed (newFormsPerDomainPerHour), so another was refused and not emailed. More can open as the hour passes. This is usually a script guessing a company's addresses: check its newest forms, and block the domain if they look made up. If it's a mail provider, add it to SHARED_MAIL_DOMAINS.`,
    fields: [
      { name: "Domain", value: plain(domain, 100) },
      { name: "Allowed an hour", value: String(limit) },
    ],
    path: `${ADMIN_PAGES.live}?view=forms&window=24h&owner=${encodeURIComponent(domain)}`,
    dedupeKey: domain,
    dedupeWindow: "hour",
  });
}

const utcHour = (hour: string) => `${hour.replace("T", " ")}:00 UTC`;
const nextHour = (hour: string) => new Date(Date.parse(`${hour}:00:00Z`) + 3600_000).toISOString().slice(11, 16) + " UTC";

/**
 * How many of the no-account endpoints opened in this hour are lists. Forms and lists share the hourly
 * allowance, so the surge and pause alerts split it out of the forms table (indexed by creation time):
 * a flood of lists is someone filling sign-up boxes, a flood of forms someone sending messages. Null if the
 * read fails, so the alert still goes.
 */
async function listsOpenedInHour(env: AlertEnv, hour: string): Promise<number | null> {
  const start = Date.parse(`${hour}:00:00Z`);
  const row = await env.DB.prepare("SELECT count(*) AS n FROM forms WHERE created_at >= ?1 AND created_at < ?2 AND kind = 'list' AND user_id IS NULL")
    .bind(start, start + 3600_000)
    .first<{ n: number }>()
    .catch(() => null);
  return row ? row.n : null;
}

const listsField = (lists: number | null) => (lists === null ? [] : [{ name: "Lists among them", value: String(lists) }]);

/**
 * Half this hour's allowance of new no-account endpoints is used. Normal traffic is a handful an hour,
 * so this is the early sign of a flood (Dec 2026), before new endpoints pause. Sent by the one request
 * whose count reached halfway, so once an hour; the dedupe key is a second guard. Forms and lists share
 * the allowance, so it says how many of them are lists.
 */
export function alertNewFormsSurge(env: AlertEnv, opened: number, limit: number, hour: string) {
  if (!env.ALERT_WEBHOOK_URL) return;
  waitUntil(newFormsSurgeAlert(env, opened, limit, hour));
}

export async function newFormsSurgeAlert(env: AlertEnv, opened: number, limit: number, hour: string, now = Date.now()) {
  const lists = await listsOpenedInHour(env, hour);
  return notifyOps(
    env,
    {
      kind: "new_forms_surge",
      title: "Surge of new email endpoints this hour",
      description: `${opened} new no-account forms and lists were opened in the hour from ${utcHour(hour)}, far more than usual. New ones pause for the rest of the hour at ${limit}. Check the newest forms and lists for one inbox, site or pattern behind them.`,
      fields: [{ name: "Opened this hour", value: String(opened) }, ...listsField(lists), { name: "Pauses at", value: String(limit) }],
      path: ADMIN_NEW_FORMS_LAST_HOUR,
      dedupeKey: hour,
    },
    now,
  );
}

/**
 * Once per hour it happens: so many new no-account endpoints opened this hour that new ones are refused
 * until the next. Normal traffic is a handful an hour, so this is almost always someone using sendm8 to
 * send confirmation emails to people who didn't ask for them (as in Dec 2026). Forms and lists share the
 * cap, so both are paused, and it says how many of them are lists.
 */
export function alertNewFormsPaused(env: AlertEnv, limit: number, hour: string) {
  if (!env.ALERT_WEBHOOK_URL) return;
  waitUntil(newFormsPausedAlert(env, limit, hour));
}

export async function newFormsPausedAlert(env: AlertEnv, limit: number, hour: string, now = Date.now()) {
  const lists = await listsOpenedInHour(env, hour);
  return notifyOps(
    env,
    {
      kind: "new_forms_paused",
      title: "New email endpoints paused for the rest of the hour",
      description: `${limit} new no-account forms and lists were opened in the hour from ${utcHour(hour)}, the most allowed. New ones are refused until ${nextHour(hour)}; existing forms and lists, and those in accounts, are unaffected. Check the newest forms and lists for one inbox, site or pattern behind them.`,
      fields: [{ name: "Hour", value: utcHour(hour) }, { name: "Cap", value: String(limit) }, ...listsField(lists), { name: "Resumes", value: nextHour(hour) }],
      path: ADMIN_NEW_FORMS_LAST_HOUR,
      dedupeKey: hour,
    },
    now,
  );
}

/**
 * Once a day it happens: the instance's sign-in code emails for the day are used up, so requests get decoys
 * until midnight UTC and nobody new can sign in by code. Normal use is far below the cap, so this is almost
 * always someone asking for codes in bulk.
 */
export function alertSignInCodesCapped(env: AlertEnv, limit: number, day: string) {
  if (!env.ALERT_WEBHOOK_URL) return;
  waitUntil(
    notifyOps(env, {
      kind: "sign_in_codes_capped",
      title: "Sign-in code emails used up for today",
      description: `${limit} sign-in code emails went out today (UTC), the most allowed (signInCodeEmailsPerDay). Until midnight UTC, asking for a code sends nothing; GitHub and Google sign-in, confirmations and notifications are unaffected. Normal use is far below this, so look for someone asking for codes in bulk.`,
      fields: [{ name: "Day", value: day }, { name: "Cap", value: String(limit) }],
      dedupeKey: day,
    }),
  );
}

/** The share of the day's AI spam checks at which the operator is warned, before they run out. */
const AI_CHECKS_WARN_AT = 0.8;

/**
 * Twice a day at most: when most of the day's AI spam checks are used, and when the last one is. `used` is the
 * count one check was just given (claimCount), and each count goes to one caller, so nothing repeats; the
 * dedupe key is a second guard.
 */
export function alertAiChecks(env: AlertEnv, used: number, limit: number, day: string) {
  const out = used === limit;
  if (!out && used !== Math.ceil(limit * AI_CHECKS_WARN_AT)) return;
  notifyOpsLater(env, {
    kind: "ai_checks",
    title: out ? "AI spam checks used up for today" : `${Math.round((used / limit) * 100)}% of today's AI spam checks are used`,
    description: out
      ? "Until midnight UTC, messages are delivered without an AI spam score. The other spam checks still run. The cap is aiSpamChecksPerDay."
      : "Once they run out, messages are delivered without an AI spam score until midnight UTC. The cap is aiSpamChecksPerDay.",
    fields: [{ name: "Used", value: `${used.toLocaleString("en-GB")} of ${limit.toLocaleString("en-GB")}` }],
    path: ADMIN_PAGES.live,
    dedupeKey: `${out ? "out" : "low"}:${day}`,
    dedupeWindow: "day",
  });
}
