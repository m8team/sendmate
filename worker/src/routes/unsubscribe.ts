import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { createRouter } from "../app";
import { getDb } from "../db/client";
import { emailAddresses } from "../db/schema";
import { escapeHtml } from "../lib/http";
import { requestLocale, rich, strong } from "../lib/i18n";
import { readUnsubscribeToken } from "../lib/unsubscribe-link";
import { pageButton, renderPage } from "../pages/layout";
import { unsubscribe, unsubscribeAction } from "../pipeline/unsubscribe";
import { addressLocale } from "../pipeline/zero-signup";

export const unsubscribeRoutes = createRouter();

function invalid(locale: Locale) {
  const t = messagesFor(locale).page.expired;
  return renderPage({ status: 400, locale, title: t.title, heading: t.heading, body: "" });
}

/** The reader's browser language, else the one their no-account forms are written in, else English. */
async function pageLocale(c: { req: { raw: Request }; env: Env }, email: string | undefined): Promise<Locale> {
  return requestLocale(c.req.raw) ?? (email ? await addressLocale(c.env, email) : null) ?? DEFAULT_LOCALE;
}

/**
 * Where a mail client that can't do one-click unsubscribe sends the reader. Nothing changes until they
 * press the button, so a link scanner opening it does nothing.
 */
unsubscribeRoutes.get("/:token", async (c) => {
  const link = await readUnsubscribeToken(c.env, c.req.param("token"));
  if (!link) return invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  const address = await getDb(c.env)
    .select({ email: emailAddresses.email, userId: emailAddresses.userId, verifiedAt: emailAddresses.verifiedAt })
    .from(emailAddresses)
    .where(eq(emailAddresses.id, link.addressId))
    .get();
  const locale = await pageLocale(c, address?.email);
  if (!address) return invalid(locale);
  const t = messagesFor(locale).page;
  const email = { email: address.email };
  const [heading, lead, button] =
    unsubscribeAction(link.kind, address) === "decline"
      ? [t.unsubscribe.stopForm, rich(t.confirm.lead, email, { email: strong(address.email) }), t.confirm.no]
      : [t.unsubscribe.heading, rich(t.unsubscribe.lead, email, { email: strong(address.email) }), t.unsubscribe.stop];
  const path = `/unsubscribe/${encodeURIComponent(c.req.param("token"))}`;
  return renderPage({
    locale,
    title: t.unsubscribe.title,
    heading,
    body: `<p>${lead}</p>
<form method="POST" action="${escapeHtml(path)}" class="actions">${pageButton(button, "", true)}</form>`,
  });
});

/**
 * RFC 8058 one-click unsubscribe: the mail client POSTs `List-Unsubscribe=One-Click` here, with no
 * session; the signed link is what authorises it. The button on the page above posts here too.
 */
unsubscribeRoutes.post("/:token", async (c) => {
  const link = await readUnsubscribeToken(c.env, c.req.param("token"));
  if (!link) return invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  const done = await unsubscribe(c.env, link.kind, link.addressId);
  const locale = await pageLocale(c, done?.email);
  if (!done) return invalid(locale);
  const t = messagesFor(locale).page;
  const email = { email: done.email };
  const [title, heading, body] =
    done.action === "decline"
      ? [t.declined.title, t.declined.heading, rich(t.declined.body, email, { email: strong(done.email) })]
      : [t.unsubscribe.title, t.unsubscribe.done, rich(t.unsubscribe.doneBody, email, { email: strong(done.email) })];
  return renderPage({ locale, title, heading, body: `<p>${body}</p>` });
});
