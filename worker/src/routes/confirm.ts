import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { createRouter } from "../app";
import { getDb } from "../db/client";
import { findByToken } from "../email/verification";
import { escapeHtml } from "../lib/http";
import { askedLocale, requestLocale, rich, strong } from "../lib/i18n";
import { urls } from "../lib/urls";
import { pageButton, pageLink, renderPage } from "../pages/layout";
import { addressLocale, confirmZeroSignup, declineZeroSignup, deliverBacklog, setAddressLocale } from "../pipeline/zero-signup";
import { captureError } from "../ops/errors";

export const confirmRoutes = createRouter();

function expired(locale: Locale) {
  const t = messagesFor(locale).page.expired;
  return renderPage({ status: 400, locale, title: t.title, heading: t.heading, body: `<p>${escapeHtml(t.body)}</p>` });
}

/**
 * The page is in the language the owner picked, else the one their browser asks for, else the one their
 * form was written in, else English. Picking one also switches the emails their forms send.
 */
confirmRoutes.get("/:token", async (c) => {
  const token = c.req.param("token");
  const address = await findByToken(getDb(c.env), token);
  const asked = askedLocale(c.req.query("lang"));
  if (!address || address.userId !== null) return expired(asked ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  if (asked) await setAddressLocale(c.env, address.email, asked);
  const locale = asked ?? requestLocale(c.req.raw) ?? (await addressLocale(c.env, address.email)) ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.confirm;
  const path = `/confirm/${encodeURIComponent(token)}`;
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
  const locale = askedLocale(body.lang) ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page;

  if (body.action === "decline") {
    const declined = await declineZeroSignup(c.env, token);
    if (!declined) return expired(locale);
    return renderPage({
      locale,
      title: t.declined.title,
      heading: t.declined.heading,
      body: `<p>${rich(t.declined.body, { email: declined.email }, { email: strong(declined.email) })}</p>`,
    });
  }

  const confirmed = await confirmZeroSignup(c.env, token);
  if (!confirmed) return expired(locale);
  c.executionCtx.waitUntil(deliverBacklog(c.env, confirmed.formIds).catch((error) => captureError(c.env, error, { where: "backlog delivery" })));
  return renderPage({
    locale,
    title: t.confirmed.title,
    heading: t.confirmed.heading,
    body: `<p>${rich(t.confirmed.body, { email: confirmed.email }, { email: strong(confirmed.email) })}</p>
<p class="muted">${escapeHtml(t.confirmed.pitch)}</p>
<div class="actions">${pageLink(t.confirmed.signIn, urls.signIn(c.env.APP_URL), true)}</div>`,
  });
});
