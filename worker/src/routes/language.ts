import { DEFAULT_LOCALE, LOCALES, messagesFor } from "@sendm8/shared/i18n";
import { createRouter } from "../app";
import { escapeHtml } from "../lib/http";
import { askedLocale, requestLocale, rich, strong } from "../lib/i18n";
import { readLanguageToken } from "../lib/language-link";
import { pageLink, renderPage } from "../pages/layout";
import { addressLocale, hasUnclaimedForms, setAddressLocale } from "../pipeline/zero-signup";

export const languageRoutes = createRouter();

/**
 * Where the "Change language" link in owner emails leads. The email links here without a language, so a
 * mail scanner opening it changes nothing; choosing one is a click on this page.
 */
languageRoutes.get("/:token", async (c) => {
  const email = await readLanguageToken(c.env, c.req.param("token"));
  const asked = askedLocale(c.req.query("lang"));
  if (!email) {
    const locale = asked ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
    const t = messagesFor(locale).page.expired;
    return renderPage({ status: 400, locale, title: t.title, heading: t.heading, body: "" });
  }
  const unclaimed = await hasUnclaimedForms(c.env, email);
  if (asked && unclaimed) await setAddressLocale(c.env, email, asked);
  const locale = asked ?? (await addressLocale(c.env, email)) ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.languagePage;
  if (!unclaimed) return renderPage({ locale, title: t.title, heading: t.title, body: `<p>${escapeHtml(t.none)}</p>` });

  const path = `/language/${encodeURIComponent(c.req.param("token"))}`;
  const choices = LOCALES.map((l) => pageLink(messagesFor(l).languageName, `${path}?lang=${l}`, l === locale).replace("<a ", `<a lang="${l}" `)).join("");
  return renderPage({
    locale,
    title: t.title,
    heading: asked ? t.saved : t.heading,
    body: `<p>${rich(t.lead, { email }, { email: strong(email) })}</p>
<nav class="actions" aria-label="${escapeHtml(messagesFor(locale).page.language)}">${choices}</nav>`,
  });
});
