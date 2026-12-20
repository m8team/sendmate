import { DEFAULT_LOCALE, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { eq } from "drizzle-orm";
import { createRouter } from "../app";
import { getDb } from "../db/client";
import { emailAddresses } from "../db/schema";
import { escapeHtml } from "../lib/http";
import { requestLocale, rich, strong } from "../lib/i18n";
import { readUnsubscribeToken } from "../lib/unsubscribe-link";
import { urls } from "../lib/urls";
import { pageButton, pageLink, renderPage } from "../pages/layout";
import { askedAgainFor, formEmails, listSummaries, unsubscribe, unsubscribeAction, type FormEmails, type ListSummaries } from "../pipeline/unsubscribe";
import { addressKinds, addressLocale } from "../pipeline/zero-signup";
import { declinedBody } from "./confirm";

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
 * A "Stop emails for this form" link's page: the question and its button while the form's emails are on,
 * then what happened and a button to turn them back on (the same link, so a mistake is undone without an
 * account), and the other way round. `changed` once the reader has pressed a button.
 */
function formEmailsPage(c: { req: { raw: Request; param: (name: "token") => string }; env: Env }, state: FormEmails, changed: boolean) {
  const locale = requestLocale(c.req.raw) ?? state.locale ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.formEmails;
  const values = { form: state.formName, email: state.email ?? "" };
  const markup = { form: strong(state.formName), email: strong(state.email ?? "") };
  if (state.claimed) {
    return renderPage({
      locale,
      title: t.title,
      heading: t.claimedHeading,
      body: `<p>${escapeHtml(t.claimedBody)}</p>\n<div class="actions">${pageLink(t.settings, urls.formNotifications(c.env.APP_URL, state.formId), true)}</div>`,
    });
  }
  const path = escapeHtml(`/unsubscribe/${encodeURIComponent(c.req.param("token"))}`);
  const signIn = pageLink(t.signIn, urls.signIn(c.env.APP_URL));
  if (!state.enabled) {
    return renderPage({
      locale,
      title: t.title,
      heading: t.offHeading(values),
      body: `<p>${rich(t.offBody, values, markup)}</p>\n<form method="POST" action="${path}" class="actions">${pageButton(t.resume, 'name="emails" value="on"', true)}${signIn}</form>`,
    });
  }
  const [heading, body] = changed ? [t.onHeading(values), rich(t.onBody, values, markup)] : [t.stopHeading(values), rich(t.stopLead, values, markup)];
  return renderPage({
    locale,
    title: t.title,
    heading,
    body: `<p>${body}</p>\n<form method="POST" action="${path}" class="actions">${pageButton(t.stop, 'name="emails" value="off"', !changed)}${changed ? signIn : ""}</form>`,
  });
}

/**
 * A list summary's "Stop these summaries" link: the same shape as formEmailsPage, for one no-account list's
 * daily summary. People keep signing up either way; only the owner's email changes.
 */
function listSummariesPage(c: { req: { raw: Request; param: (name: "token") => string }; env: Env }, state: ListSummaries, changed: boolean) {
  const locale = requestLocale(c.req.raw) ?? state.locale ?? DEFAULT_LOCALE;
  const page = messagesFor(locale).page;
  const t = page.listSummaries;
  const values = { list: state.listName, email: state.email ?? "" };
  const markup = { list: strong(state.listName), email: strong(state.email ?? "") };
  if (state.claimed) {
    return renderPage({
      locale,
      title: t.title,
      heading: t.claimedHeading,
      body: `<p>${escapeHtml(t.claimedBody)}</p>\n<div class="actions">${pageLink(t.dashboard, urls.dashboard(c.env.APP_URL), true)}</div>`,
    });
  }
  const path = escapeHtml(`/unsubscribe/${encodeURIComponent(c.req.param("token"))}`);
  const signIn = pageLink(page.confirmedList.signIn, urls.signIn(c.env.APP_URL));
  if (!state.enabled) {
    return renderPage({
      locale,
      title: t.title,
      heading: t.offHeading(values),
      body: `<p>${rich(t.offBody, values, markup)}</p>\n<form method="POST" action="${path}" class="actions">${pageButton(t.resume, 'name="summaries" value="on"', true)}${signIn}</form>`,
    });
  }
  const [heading, body] = changed ? [t.onHeading(values), rich(t.onBody, values, markup)] : [t.stopHeading(values), rich(t.stopLead, values, markup)];
  return renderPage({
    locale,
    title: t.title,
    heading,
    body: `<p>${body}</p>\n<form method="POST" action="${path}" class="actions">${pageButton(t.stop, 'name="summaries" value="off"', !changed)}${changed ? signIn : ""}</form>`,
  });
}

/**
 * Where a mail client that can't do one-click unsubscribe sends the reader. Nothing changes until they
 * press the button, so a link scanner opening it does nothing.
 */
unsubscribeRoutes.get("/:token", async (c) => {
  const link = await readUnsubscribeToken(c.env, c.req.param("token"));
  if (!link) return invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  if (link.kind === "form") {
    const state = await formEmails(c.env, link.channelId);
    return state ? formEmailsPage(c, state, false) : invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  }
  if (link.kind === "list") {
    const state = await listSummaries(c.env, link.listId);
    return state ? listSummariesPage(c, state, false) : invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  }
  const address = await getDb(c.env)
    .select({ email: emailAddresses.email, userId: emailAddresses.userId, verifiedAt: emailAddresses.verifiedAt })
    .from(emailAddresses)
    .where(eq(emailAddresses.id, link.addressId))
    .get();
  const locale = await pageLocale(c, address?.email);
  if (!address) return invalid(locale);
  const t = messagesFor(locale).page;
  const email = { email: address.email };
  const bold = { email: strong(address.email) };
  // A confirmed address asked again (about a list opened next to its form, say) is asked about that one.
  const asked = await askedAgainFor(c.env, link.kind, address);
  // A list's owner is asked about the list: "Not me" stops it, and once confirmed it's the daily summary that stops.
  const lists = asked ? asked === "lists" : !address.userId && (await addressKinds(c.env, address.email)) === "lists";
  const [heading, lead, button] =
    unsubscribeAction(link.kind, address, asked !== null) === "decline"
      ? lists
        ? [t.unsubscribe.stopList, rich(t.confirmList.lead, email, bold), t.confirm.no]
        : [t.unsubscribe.stopForm, rich(t.confirm.lead, email, bold), t.confirm.no]
      : lists
        ? [t.unsubscribeList.heading, rich(t.unsubscribeList.lead, email, bold), t.unsubscribe.stop]
        : [t.unsubscribe.heading, rich(t.unsubscribe.lead, email, bold), t.unsubscribe.stop];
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
  if (link.kind === "form") {
    // The page's buttons say which way; anything else (a bare POST) only ever turns the emails off.
    const body = await c.req.parseBody();
    const state = await formEmails(c.env, link.channelId, body.emails === "on");
    return state ? formEmailsPage(c, state, true) : invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  }
  if (link.kind === "list") {
    // As for a form's link: only the page's "on" button turns summaries back on; anything else turns them off.
    const body = await c.req.parseBody();
    const state = await listSummaries(c.env, link.listId, body.summaries === "on");
    return state ? listSummariesPage(c, state, true) : invalid(requestLocale(c.req.raw) ?? DEFAULT_LOCALE);
  }
  const done = await unsubscribe(c.env, link.kind, link.addressId);
  const locale = await pageLocale(c, done?.email);
  if (!done) return invalid(locale);
  const t = messagesFor(locale).page;
  const email = { email: done.email };
  const [title, heading, body] =
    done.action === "decline"
      ? [t.declined.title, t.declined.heading, declinedBody(t, done.kinds, done.email)]
      : done.kinds === "lists"
        ? [t.unsubscribe.title, t.unsubscribeList.done, rich(t.unsubscribeList.doneBody, email, { email: strong(done.email) })]
        : [t.unsubscribe.title, t.unsubscribe.done, rich(t.unsubscribe.doneBody, email, { email: strong(done.email) })];
  return renderPage({ locale, title, heading, body: `<p>${body}</p>` });
});
