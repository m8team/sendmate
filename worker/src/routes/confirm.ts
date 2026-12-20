import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { createRouter } from "../app";
import { getDb } from "../db/client";
import { findByToken } from "../email/verification";
import { hashIp } from "../lib/crypto";
import { clientIp, escapeHtml } from "../lib/http";
import { askedLocale, requestLocale, rich, strong } from "../lib/i18n";
import { urls } from "../lib/urls";
import { pageButton, pageLink, renderPage } from "../pages/layout";
import { addressLocale, confirmZeroSignup, declineZeroSignup, deliverBacklog, formForExpiredLink, onlyListsWaiting, resendConfirmation, setAddressLocale } from "../pipeline/zero-signup";
import { captureError } from "../ops/errors";

export const confirmRoutes = createRouter();

const confirmPath = (token: string) => `/confirm/${encodeURIComponent(token)}`;

/**
 * A link that no longer works. When it was the latest link for a form that still waits, the page offers to
 * email a fresh one to the same address: a button (a POST), so a mail scanner opening the link sends nothing.
 */
async function expired(env: Env, token: string, chosen: Locale | null) {
  const form = await formForExpiredLink(env, token);
  const locale = chosen ?? form?.settings.locale ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.expired;
  const body = form
    ? `<p>${escapeHtml(t.resendBody)}</p>
<form method="POST" action="${escapeHtml(`${confirmPath(token)}/resend`)}" class="actions">
<input type="hidden" name="lang" value="${locale}">
${pageButton(t.resend, "", true)}
</form>`
    : `<p>${escapeHtml(t.body)}</p>`;
  return renderPage({ status: 400, locale, title: t.title, heading: t.heading, body });
}

/**
 * The page is in the language the owner picked, else the one their browser asks for, else the one their
 * form was written in, else English. Picking one also switches the emails their forms send.
 */
confirmRoutes.get("/:token", async (c) => {
  const token = c.req.param("token");
  const address = await findByToken(getDb(c.env), token);
  const asked = askedLocale(c.req.query("lang"));
  if (!address || address.userId !== null) return expired(c.env, token, asked ?? requestLocale(c.req.raw));
  if (asked) await setAddressLocale(c.env, address.email, asked);
  const locale = asked ?? requestLocale(c.req.raw) ?? (await addressLocale(c.env, address.email)) ?? DEFAULT_LOCALE;
  const page = messagesFor(locale).page;
  // A list delivers nothing, so when only lists wait the page asks whether the list is theirs.
  const t = (await onlyListsWaiting(c.env, address.email)) ? { ...page.confirm, ...page.confirmList } : page.confirm;
  const path = confirmPath(token);
  // Like /verify, this needs a click (POST) so link scanners can't confirm or decline on someone's behalf.
  return renderPage({
    locale,
    title: t.title,
    heading: t.heading,
    switcher: (l) => `${path}?lang=${l}`,
    body: `<p>${rich(t.lead, { email: address.email }, { email: strong(address.email) })}</p>
<form method="POST" action="${escapeHtml(path)}" class="actions">
<input type="hidden" name="lang" value="${locale}">
${pageButton(t.yes, 'name="action" value="confirm"', true)}${pageButton(t.no, 'name="action" value="decline"')}
</form>`,
  });
});

confirmRoutes.post("/:token", async (c) => {
  const token = c.req.param("token");
  const body = await c.req.parseBody();
  const chosen = askedLocale(body.lang) ?? requestLocale(c.req.raw);
  const locale = chosen ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page;

  if (body.action === "decline") {
    const declined = await declineZeroSignup(c.env, token);
    if (!declined) return expired(c.env, token, chosen);
    return renderPage({
      locale,
      title: t.declined.title,
      heading: t.declined.heading,
      body: `<p>${rich(t.declined.body, { email: declined.email }, { email: strong(declined.email) })}</p>`,
    });
  }

  const confirmed = await confirmZeroSignup(c.env, token);
  if (!confirmed) return expired(c.env, token, chosen);
  c.executionCtx.waitUntil(deliverBacklog(c.env, confirmed.formIds).catch((error) => captureError(c.env, error, { where: "backlog delivery" })));
  // Only lists were waiting: nothing is on its way, the list is live.
  const done = confirmed.lists > 0 && confirmed.lists === confirmed.formIds.length ? { ...t.confirmed, ...t.confirmedList } : t.confirmed;
  return renderPage({
    locale,
    title: done.title,
    heading: done.heading,
    body: `<p>${rich(done.body, { email: confirmed.email }, { email: strong(confirmed.email) })}</p>
<p class="muted">${escapeHtml(done.pitch)}</p>
<div class="actions">${pageLink(done.signIn, urls.signIn(c.env.APP_URL), true)}</div>`,
  });
});

/**
 * The expired-link page's button. Works from the expired link alone, so nobody can name an address to be
 * emailed: the link must be the latest one sent to it, for a form that still waits (formForExpiredLink).
 * Rate-limited per IP like other public actions, and the email itself is capped like any confirmation.
 * Whether it went or not, the page says nothing about why: a bounce, "Not me" and a used-up day look alike.
 */
confirmRoutes.post("/:token/resend", async (c) => {
  const token = c.req.param("token");
  const body = await c.req.parseBody();
  const chosen = askedLocale(body.lang) ?? requestLocale(c.req.raw);

  const ipHash = await hashIp(c.env.IP_HASH_SECRET, clientIp(c.req.raw));
  const limited = await c.env.RL_PUBLIC_ACTIONS?.limit({ key: `resend:${ipHash ?? "unknown"}` });
  if (limited?.success === false) {
    const locale = chosen ?? DEFAULT_LOCALE;
    const t = messagesFor(locale).page;
    return renderPage({ status: 429, locale, title: t.resend.failedTitle, heading: t.resend.failedHeading, body: `<p>${escapeHtml(t.challenge.tooMany)}</p>` });
  }

  const form = await formForExpiredLink(c.env, token);
  if (!form) return expired(c.env, token, chosen);
  const locale = chosen ?? form.settings.locale ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page;
  if (!(await resendConfirmation(c.env, form))) {
    return renderPage({
      locale,
      title: t.resend.failedTitle,
      heading: t.resend.failedHeading,
      body: `<p>${escapeHtml(t.resend.failedBody)}</p>
<div class="actions">${pageLink(t.confirmed.signIn, urls.signIn(c.env.APP_URL), true)}</div>`,
    });
  }
  return renderPage({ locale, title: t.resend.title, heading: t.resend.heading, body: `<p>${escapeHtml(t.resend.body)}</p>` });
});
