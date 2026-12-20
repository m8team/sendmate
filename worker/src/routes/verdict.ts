import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { createRouter } from "../app";
import { getDb, type FormRow, type SubmissionRow } from "../db/client";
import { forms, submissions } from "../db/schema";
import { dateTime, digestSummary } from "../email/templates";
import { escapeHtml } from "../lib/http";
import { requestLocale, rich, strong } from "../lib/i18n";
import { urls } from "../lib/urls";
import { readVerdictToken, verdictUrl, type VerdictAction } from "../lib/verdict-link";
import { pageButton, pageLink, renderPage } from "../pages/layout";
import { deliverRescued, ownerMove } from "../pipeline/verdict";

/**
 * Where an email's "Mark as spam" and "Not spam" links land. Opening one shows the message and a button;
 * only the button (a POST) moves it, the same way the dashboard does (pipeline/verdict.ts), so the
 * owner's verdict teaches the spam check and a rescued message is delivered. Each page that moves a
 * message offers to undo it. No session: the signed link is what authorises it, for that one message.
 */
export const verdictRoutes = createRouter();

type Row = { submission: SubmissionRow; form: Pick<FormRow, "name" | "userId" | "settings"> };

const target = (action: VerdictAction) => (action === "spam" ? "spam" : "ok");

/** The reader's browser language, else the one a no-account form's emails are written in, else English. */
const pageLocale = (req: Request, row?: Row): Locale => requestLocale(req) ?? (row && !row.form.userId ? row.form.settings.locale : undefined) ?? DEFAULT_LOCALE;

async function load(env: Env, submissionId: string): Promise<Row | undefined> {
  return getDb(env)
    .select({ submission: submissions, form: { name: forms.name, userId: forms.userId, settings: forms.settings } })
    .from(submissions)
    .innerJoin(forms, eq(forms.id, submissions.formId))
    .where(eq(submissions.id, submissionId))
    .get();
}

function gone(locale: Locale, expired: boolean, appUrl: string) {
  const t = messagesFor(locale).page;
  return renderPage({
    status: 400,
    locale,
    title: t.expired.title,
    heading: t.expired.heading,
    body: expired ? `<p>${escapeHtml(t.verdict.expired)}</p>\n<div class="actions">${pageLink(t.verdict.signIn, urls.signIn(appUrl), true)}</div>` : "",
  });
}

/** The message as the digest lists it, so the owner can tell which one this is. */
const preview = (locale: Locale, submission: SubmissionRow) =>
  `<p class="muted">${escapeHtml(dateTime(locale, submission.createdAt))}<br>${escapeHtml(digestSummary(submission.data, messagesFor(locale).email.digest.noFields))}</p>`;

const postTo = (url: string, label: string, primary: boolean) =>
  `<form method="POST" action="${escapeHtml(new URL(url).pathname)}" class="actions">${pageButton(label, "", primary)}</form>`;

/**
 * The page for a message and a link's action: the question and its button while the message isn't
 * where the link would put it; once it is, what happened and a button to undo it.
 */
async function verdictPage(env: Env, locale: Locale, action: VerdictAction, row: Row, rescued = false): Promise<Response> {
  const t = messagesFor(locale).page.verdict;
  const { submission, form } = row;
  const values = { form: form.name };
  const markup = { form: strong(form.name) };

  if (submission.status !== "ok" && submission.status !== "spam") {
    return renderPage({ locale, title: t.title, heading: t.stuckHeading, body: `<p>${escapeHtml(t.stuckBody)}</p>\n<div class="actions">${pageLink(t.signIn, urls.signIn(env.APP_URL), true)}</div>` });
  }
  if (submission.status !== target(action)) {
    const [heading, lead, button] = action === "spam" ? [t.spamHeading, t.spamLead, t.spam] : [t.notSpamHeading, t.notSpamLead, t.notSpam];
    return renderPage({
      locale,
      title: t.title,
      heading,
      body: `<p>${rich(lead, values, markup)}</p>\n${preview(locale, submission)}\n${postTo(await verdictUrl(env, action, submission.id), button, true)}`,
    });
  }

  const undo = action === "spam" ? "not_spam" : "spam";
  const [heading, body] =
    action === "spam"
      ? [t.spamDone, rich(t.spamDoneBody, values, markup)]
      : [t.notSpamDone, rich(t.notSpamDoneBody, values, markup)];
  return renderPage({
    locale,
    title: t.title,
    heading,
    body: `<p>${body}</p>\n${rescued ? `<p>${escapeHtml(t.delivering)}</p>\n` : ""}${preview(locale, submission)}\n${postTo(await verdictUrl(env, undo, submission.id), t.undo, false)}`,
  });
}

verdictRoutes.get("/:token", async (c) => {
  const link = await readVerdictToken(c.env, c.req.param("token"));
  if (!link || link === "expired") return gone(pageLocale(c.req.raw), link === "expired", c.env.APP_URL);
  const row = await load(c.env, link.submissionId);
  if (!row) return gone(pageLocale(c.req.raw), false, c.env.APP_URL);
  return verdictPage(c.env, pageLocale(c.req.raw, row), link.action, row);
});

verdictRoutes.post("/:token", async (c) => {
  const link = await readVerdictToken(c.env, c.req.param("token"));
  if (!link || link === "expired") return gone(pageLocale(c.req.raw), link === "expired", c.env.APP_URL);
  const row = await load(c.env, link.submissionId);
  if (!row) return gone(pageLocale(c.req.raw), false, c.env.APP_URL);
  const locale = pageLocale(c.req.raw, row);
  const { submission } = row;
  // Held (and anything else that isn't in the inbox or spam) isn't the owner's to move, as in the dashboard.
  if ((submission.status !== "ok" && submission.status !== "spam") || submission.status === target(link.action)) {
    return verdictPage(c.env, locale, link.action, row);
  }

  const move = ownerMove(submission, target(link.action));
  const updated = await getDb(c.env).update(submissions).set(move.set).where(eq(submissions.id, submission.id)).returning().get();
  if (move.rescued) deliverRescued(c.env, c.executionCtx, updated.id);
  return verdictPage(c.env, locale, link.action, { ...row, submission: updated }, move.rescued);
});
