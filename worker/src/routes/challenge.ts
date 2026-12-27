import { and, eq } from "drizzle-orm";
import { createRouter } from "../app";
import { getDb } from "../db/client";
import { forms, submissions } from "../db/schema";
import { hashIp } from "../lib/crypto";
import { clientIp, escapeHtml } from "../lib/http";
import { CHALLENGE_ACTION, TURNSTILE_SCRIPT, turnstileEnabled, verifyTurnstile } from "../lib/turnstile";
import { pageButton, renderPage } from "../pages/layout";
import { rich, requestLocale, strong } from "../lib/i18n";
import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { dispatchRetryAt, dispatchStored, originOf, pendingConfirmationNote } from "../pipeline/zero-signup";
import { thanksUrl } from "./submit";
import { captureError } from "../ops/errors";

export const challengeRoutes = createRouter();

/** Visitors have an hour to pass the check; cleanup removes stale ones later. */
export const CHALLENGE_TTL_MS = 60 * 60 * 1000;

async function loadPending(env: Env, id: string) {
  const row = await getDb(env)
    .select({ submission: submissions, form: forms })
    .from(submissions)
    .innerJoin(forms, eq(forms.id, submissions.formId))
    .where(eq(submissions.id, id))
    .get();
  if (!row || row.submission.status !== "pending_challenge" || Date.now() - row.submission.createdAt > CHALLENGE_TTL_MS) return null;
  return row;
}

function expiredPage(locale: Locale) {
  const t = messagesFor(locale).page.challenge;
  return renderPage({
    status: 410,
    locale,
    title: t.expiredTitle,
    heading: t.expiredHeading,
    body: `<p>${escapeHtml(t.expiredBody)}</p>`,
  });
}

function challengePage(env: Env, locale: Locale, id: string, formName: string, error?: string) {
  const t = messagesFor(locale).page.challenge;
  return renderPage({
    status: error ? 400 : 200,
    locale,
    title: t.title,
    heading: t.heading,
    head: `<script src="${TURNSTILE_SCRIPT}?hl=${encodeURIComponent(locale.toLowerCase())}" async defer></script>`,
    body: `<p>${rich(t.lead, { form: formName }, { form: strong(formName) })}</p>
${error ? `<p class="alert" role="alert">${escapeHtml(error)}</p>` : ""}
<form method="POST" action="/c/${escapeHtml(id)}" id="challenge">
<div class="cf-turnstile" data-sitekey="${escapeHtml(env.TURNSTILE_SITE_KEY)}" data-action="${CHALLENGE_ACTION}" data-language="${escapeHtml(locale.toLowerCase())}" data-callback="sendm8Passed"></div>
<noscript><p>${escapeHtml(t.noScript)}</p></noscript>
<div class="actions">${pageButton(t.send, 'type="submit"', true)}</div>
</form>
<script>function sendm8Passed(){document.getElementById("challenge").submit()}</script>`,
  });
}

challengeRoutes.get("/:id", async (c) => {
  const locale = requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const row = await loadPending(c.env, c.req.param("id"));
  if (!row || !turnstileEnabled(c.env)) return expiredPage(locale);
  return challengePage(c.env, locale, row.submission.id, row.form.name);
});

challengeRoutes.post("/:id", async (c) => {
  const env = c.env;
  const locale = requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.challenge;
  const row = await loadPending(env, c.req.param("id"));
  if (!row || !turnstileEnabled(env)) return expiredPage(locale);

  const ip = clientIp(c.req.raw);
  const limited = await env.RL_PUBLIC_ACTIONS?.limit({ key: `challenge:${(await hashIp(env.IP_HASH_SECRET, ip)) ?? "unknown"}` });
  if (limited?.success === false) return challengePage(env, locale, row.submission.id, row.form.name, t.tooMany);

  const body = await c.req.parseBody();
  const token = typeof body["cf-turnstile-response"] === "string" ? body["cf-turnstile-response"] : undefined;
  const result = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, {
    remoteIp: ip,
    expectedAction: CHALLENGE_ACTION,
    expectedHostname: new URL(env.APP_URL).hostname,
  });
  if (!result.success) {
    const message = result.unavailable ? t.unavailable : t.failed;
    return challengePage(env, locale, row.submission.id, row.form.name, message);
  }

  const { next, ...meta } = row.submission.meta;
  // Conditional update so a double-submit can't release (and deliver) twice.
  const released = await getDb(env)
    .update(submissions)
    // Queued for the retry cron in the same write, in case the dispatch below is cut off.
    .set({ status: "ok", meta, retryAt: dispatchRetryAt(row.form, "ok", Date.now()) })
    .where(and(eq(submissions.id, row.submission.id), eq(submissions.status, "pending_challenge")))
    .returning({ id: submissions.id })
    .get();

  // Read before the dispatch below, which may send the confirmation and move its timestamp.
  const pending = released && !next ? await pendingConfirmationNote(env, row.form) : null;
  if (released) {
    c.executionCtx.waitUntil(dispatchStored(env, row.form, released.id, originOf(meta)).catch((error) => captureError(env, error, { where: "dispatch after challenge", submissionId: released.id })));
  }
  return c.redirect(next ?? thanksUrl(env.APP_URL, meta.referrer ?? undefined, pending), 303);
});
