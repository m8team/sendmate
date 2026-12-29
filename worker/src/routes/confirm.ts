import { goLiveHtml, goLivePrompt, HEARD_FROM_AI_NAMES, HEARD_FROM_CHOICES, HEARD_FROM_DETAIL_MAX, type HeardFrom } from "@sendm8/shared";
import { DEFAULT_LOCALE, messagesFor, type Locale, type Messages } from "@sendm8/shared/i18n";
import type { Context } from "hono";
import { createRouter, type AppEnv } from "../app";
import { getAuth } from "../auth";
import { getLimits } from "../config";
import { getDb } from "../db/client";
import { findByToken } from "../email/verification";
import { hashIp } from "../lib/crypto";
import { clientIp, escapeHtml } from "../lib/http";
import { askedLocale, requestLocale, rich, strong } from "../lib/i18n";
import { hasSessionCookie, syncHint } from "../lib/signed-in-hint";
import { urls } from "../lib/urls";
import { pageButton, pageLink, renderPage } from "../pages/layout";
import { findTokenAddress } from "../email/verification";
import {
  addressKinds,
  addressLocale,
  confirmZeroSignup,
  declineZeroSignup,
  deliverBacklog,
  formForExpiredLink,
  onlyListsWaiting,
  resendConfirmation,
  setAddressLocale,
  stoppedKinds,
  type StoppedKinds,
} from "../pipeline/zero-signup";
import { captureError } from "../ops/errors";
import { claimAtSignIn, signedInAs } from "../pipeline/claim-at-sign-in";
import { codeAccount } from "../pipeline/code-account";
import { liveSite } from "../pipeline/live-site";
import { issueTicket, OPEN_DASHBOARD_PATH, spendTicket, ticketCookie, ticketCookieFrom } from "../pipeline/open-dashboard";
import { signInAsKnownAddress } from "../pipeline/sign-in-code";
import {
  HEARD_FROM_DETAIL_MINUTES,
  HEARD_FROM_PATH,
  HEARD_FROM_TICKET_MINUTES,
  issueHeardFromTicket,
  postedDetail,
  postedSource,
  recordAddressAnswer,
  recordAddressDetail,
  shouldAskHeardFrom,
  spendHeardFromTicket,
} from "../pipeline/heard-from-page";
import { maskEmail } from "../ops/alerts";
import { alertHeardFrom } from "../ops/events";

export const confirmRoutes = createRouter();

const confirmPath = (token: string) => `/confirm/${encodeURIComponent(token)}`;

/** The "Not me" result's sentence, for what stopped: a form's, a list's, or one about both. */
export function declinedBody(page: Messages["page"], kinds: StoppedKinds, email: string): string {
  const message = kinds === "lists" ? page.declinedList.body : kinds === "mixed" ? page.declinedList.mixedBody : page.declined.body;
  return rich(message, { email }, { email: strong(email) });
}

/**
 * A link that no longer works. When it was the latest link for a form that still waits, the page offers to
 * email a fresh one to the same address: a button (a POST), so a mail scanner opening the link sends nothing.
 */
async function expired(env: Env, token: string, chosen: Locale | null) {
  const form = await formForExpiredLink(env, token);
  const locale = chosen ?? form?.settings.locale ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page.expired;
  // A fresh link comes with the next submission, or for a list with the next sign-up.
  const address = form ? null : await findTokenAddress(getDb(env), token);
  const list = form ? form.kind === "list" : address && !address.userId ? (await addressKinds(env, address.email)) === "lists" : false;
  const body = form
    ? `<p>${escapeHtml(t.resendBody)}</p>
<form method="POST" action="${escapeHtml(`${confirmPath(token)}/resend`)}" class="actions">
<input type="hidden" name="lang" value="${locale}">
${pageButton(t.resend, "", true)}
</form>`
    : `<p>${escapeHtml(list ? t.listBody : t.body)}</p>`;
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

/** The signed-in user, if the request has a session. Only looked up when there's a session cookie at all. */
async function signedInUser(c: Context<AppEnv>) {
  if (!hasSessionCookie(c.req.header("cookie"))) return null;
  return (await getAuth(c.env).api.getSession({ headers: c.req.raw.headers }).catch(() => null))?.user ?? null;
}

/** Signing in without a password from these pages goes with codes: 0 codes per inbox turns both off. */
const openDashboardOn = (env: Env) => getLimits(env).signInCodesPerInboxPerDay > 0;

/**
 * What the confirmed page offers after its pitch (pipeline/open-dashboard.ts): the "Open your dashboard"
 * button, with the cookie that ties it to this browser, only for an address with no account yet, where it
 * makes that account; otherwise what to do instead. Never for an address an account already signs in with:
 * anyone can post to /f/<that address> and set off a confirm email, and whoever ends up holding the link (a
 * colleague it was forwarded to, a ticketing system) mustn't get into the account. That owner signs in the
 * usual way. The button never switches accounts either: someone already signed in as another account is
 * told how to bring the address into that one.
 */
async function nextStep(c: Context<AppEnv>, email: string, locale: Locale, list: boolean): Promise<{ html: string; cookie?: string; ticket?: string }> {
  const t = messagesFor(locale).page;
  const done = list ? t.confirmedList : t.confirmed;
  const o = t.openDashboard;
  const signIn = { html: `<p class="muted">${escapeHtml(done.pitch)}</p>\n<div class="actions">${pageLink(done.signIn, urls.signIn(c.env.APP_URL), true)}</div>` };
  if (!openDashboardOn(c.env)) return signIn;

  const account = await codeAccount(c.env, email);
  const current = await signedInUser(c);
  if (current) {
    const theirs = account.kind === "user" && account.userId === current.id;
    const note = theirs ? "" : `<p>${rich(o.signedInOther, { email, current: current.email }, { email: strong(email), current: strong(current.email) })}</p>\n`;
    return { html: `${note}<div class="actions">${pageLink(o.button, urls.dashboard(c.env.APP_URL), true)}</div>` };
  }
  if (account.kind === "attached") {
    return { html: `<p>${rich(o.attached, { email }, { email: strong(email) })}</p>\n<div class="actions">${pageLink(o.signIn, urls.signIn(c.env.APP_URL), true)}</div>` };
  }
  if (account.kind !== "new") return signIn;
  // Only when this site's own confirm page sent the POST. Another site could otherwise post someone's own
  // confirm link from a victim's browser and leave that browser holding a button to sign in to the
  // attacker's new account (login CSRF). The confirmation itself works either way.
  if (c.req.header("origin") !== new URL(c.env.APP_URL).origin) return signIn;

  const { ticket, browser } = await issueTicket(c.env, account.email);
  const minutes = getLimits(c.env).signInCodeMinutes;
  return {
    html: `<p class="muted">${escapeHtml(list ? o.listPitch : o.pitch)}</p>
<form method="POST" action="${OPEN_DASHBOARD_PATH}" class="actions">
<input type="hidden" name="ticket" value="${ticket}">
<input type="hidden" name="lang" value="${locale}">
${pageButton(o.button, "", true)}
</form>
<p class="muted">${rich(o.note, { email: account.email, minutes }, { email: strong(account.email) })}</p>`,
    cookie: ticketCookie(c.req.url, browser, minutes * 60),
    ticket,
  };
}

/**
 * How to put the form on a website, or "" once one of the confirmed forms has had a message from one. Most
 * forms start as a test an AI tool sends, and a third of confirmed ones never reached a real site.
 * It comes after the dashboard button: above it, the button was pushed down the page and fewer people pressed it.
 * There's no copy button, as these pages have no scripts: one click selects the whole box instead.
 */
async function goLive(env: Env, formIds: string[], locale: Locale): Promise<string> {
  const formId = formIds[0];
  if (!formId || (await liveSite(env, formIds))) return "";
  const t = messagesFor(locale).page.goLive;
  const endpoint = `${env.APP_URL}/f/${formId}`;
  return `
<section class="live">
<h2>${escapeHtml(t.heading)}</h2>
<p>${escapeHtml(t.body)}</p>
<pre dir="ltr" lang="en" tabindex="0">${escapeHtml(goLivePrompt(endpoint))}</pre>
<details><summary>${escapeHtml(t.html)}</summary>
<pre dir="ltr" lang="en" tabindex="0">${escapeHtml(goLiveHtml(endpoint))}</pre>
</details>
</section>`;
}

/** The "Open your dashboard" button again, on the page after the question, for the ticket the confirmed page held. */
function dashboardButton(ticket: string, locale: Locale): string {
  const o = messagesFor(locale).page.openDashboard;
  return `<form method="POST" action="${OPEN_DASHBOARD_PATH}" class="actions">
<input type="hidden" name="ticket" value="${escapeHtml(ticket)}">
<input type="hidden" name="lang" value="${locale}">
${pageButton(o.button, "", true)}
</form>`;
}

/**
 * The optional "How did you hear about sendm8?" under the confirmed page's next step (pipeline/heard-from-page.ts),
 * or "" when this address or its account has answered. A form of plain buttons, one tap, below the main
 * action and quieter than it. It carries the dashboard button's ticket, if there is one, so the page after
 * can offer the button again: the ticket still needs this browser's cookie, as on the confirmed page.
 */
async function heardFromAsk(c: Context<AppEnv>, address: { id: string; email: string }, locale: Locale, dashboard?: string): Promise<string> {
  if (!(await shouldAskHeardFrom(c.env, address))) return "";
  const q = messagesFor(locale).page.heardFrom;
  const ticket = await issueHeardFromTicket(c.env, { step: "answer", addressId: address.id, email: address.email }, HEARD_FROM_TICKET_MINUTES);
  return `<form method="POST" action="${HEARD_FROM_PATH}" class="ask">
<input type="hidden" name="hf" value="${ticket}">
<input type="hidden" name="lang" value="${locale}">
${dashboard ? `<input type="hidden" name="dash" value="${escapeHtml(dashboard)}">\n` : ""}<fieldset>
<legend>${escapeHtml(q.title)} <span class="muted">${escapeHtml(q.oneTap)}</span></legend>
<div class="chips">
${HEARD_FROM_CHOICES.map((value) => `<button type="submit" class="chip" name="source" value="${value}">${escapeHtml(q.choices[value])}</button>`).join("\n")}
</div>
</fieldset>
</form>`;
}

/**
 * The optional name or few words under an answer, on the page after it. The names and the box are two
 * forms carrying the same single-use ticket: one form would send the empty box along with a tapped name,
 * and Enter in the box would press the first name. Whichever is used first spends the ticket.
 */
function heardFromExtra(locale: Locale, ticket: string, source: HeardFrom, dashboard: string | null): string {
  const q = messagesFor(locale).page.heardFrom;
  const ai = source === "ai_tool";
  const hidden = `<input type="hidden" name="hf" value="${ticket}">
<input type="hidden" name="lang" value="${locale}">
${dashboard ? `<input type="hidden" name="dash" value="${escapeHtml(dashboard)}">\n` : ""}`;
  const names = ai
    ? `<form method="POST" action="${HEARD_FROM_PATH}" class="ask ask-first">
${hidden}<fieldset>
<legend>${escapeHtml(q.whichOne)} <span class="muted">${escapeHtml(q.optional)}</span></legend>
<div class="chips">
${HEARD_FROM_AI_NAMES.map((name) => `<button type="submit" class="chip" name="detail" value="${escapeHtml(name)}" dir="ltr">${escapeHtml(name)}</button>`).join("\n")}
</div>
</fieldset>
</form>\n`
    : "";
  const placeholder = ai ? q.placeholderAi : source === "friend" ? q.placeholderFriend : q.placeholderOther;
  return `${names}<form method="POST" action="${HEARD_FROM_PATH}" class="ask${ai ? "" : " ask-first"}">
${hidden}<label for="hf-detail">${escapeHtml(ai ? q.orTypeAnother : q.anythingToAdd)} <span class="muted">${escapeHtml(q.optional)}</span></label>
<div class="ask-row">
<input id="hf-detail" class="input" name="detail" maxlength="${HEARD_FROM_DETAIL_MAX}" placeholder="${escapeHtml(placeholder)}" autocomplete="off">
<button type="submit" class="btn">${escapeHtml(q.save)}</button>
</div>
</form>`;
}

/**
 * The "Open your dashboard" button (pipeline/open-dashboard.ts). Registered before /:token so it isn't
 * taken for a confirm link. Signs in exactly as a sign-in code does, then goes to the dashboard. Whatever
 * happens, the ticket is spent and the browser's cookie cleared.
 */
confirmRoutes.post("/sign-in", async (c) => {
  const body = await c.req.parseBody();
  const locale = askedLocale(body.lang) ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const o = messagesFor(locale).page.openDashboard;
  const page = (status: number, heading: string, html: string) => {
    const res = renderPage({ status, locale, title: o.title, heading, body: html });
    res.headers.append("set-cookie", ticketCookie(c.req.url, "", 0));
    return res;
  };
  const signInLink = `<div class="actions">${pageLink(o.signIn, urls.signIn(c.env.APP_URL), true)}</div>`;
  const expiredPage = () => page(400, o.expiredHeading, `<p>${escapeHtml(o.expiredBody)}</p>\n${signInLink}`);

  // The button is a form on this site's own page. Another site's form can't use it (its Origin differs, and
  // the SameSite=Strict cookie stays behind), so nobody can be signed in to an account of someone else's choosing.
  if (c.req.header("origin") !== new URL(c.env.APP_URL).origin || !openDashboardOn(c.env)) return expiredPage();
  const email = await spendTicket(c.env, typeof body.ticket === "string" ? body.ticket : "", ticketCookieFrom(c.req.header("cookie")));
  if (!email) return expiredPage();

  // Things may have changed since the page was shown: decide again, the same way.
  const account = await codeAccount(c.env, email);
  const current = await signedInUser(c);
  if (current && !(account.kind === "user" && account.userId === current.id)) {
    return page(200, o.signedInHeading, `<p>${rich(o.signedInOther, { email, current: current.email }, { email: strong(email), current: strong(current.email) })}</p>
<div class="actions">${pageLink(o.button, urls.dashboard(c.env.APP_URL), true)}</div>`);
  }
  if (account.kind === "attached") {
    return page(200, o.attachedHeading, `<p>${rich(o.attached, { email }, { email: strong(email) })}</p>\n${signInLink}`);
  }
  // Only a new account: no ticket is made for an address an account signs in with, and if one became so since,
  // it's refused here too (see nextStep).
  const signedIn = current ? null : account.kind === "new" ? await signInAsKnownAddress(c.env, c.req.raw.headers, account.email) : null;
  if (!current && !signedIn) return expiredPage();
  // The form goes in now, not when the dashboard loads: it may never load.
  if (signedIn) await claimAtSignIn(c.env, c.executionCtx, await signedInAs(signedIn));

  const res = new Response(null, { status: 303, headers: { location: urls.dashboard(c.env.APP_URL), "cache-control": "no-store" } });
  for (const cookie of signedIn?.headers.getSetCookie() ?? []) res.headers.append("set-cookie", cookie);
  res.headers.append("set-cookie", ticketCookie(c.req.url, "", 0));
  // The marker the static pages read to say "Dashboard", set alongside the session as /api does.
  return syncHint(c.req.raw, res);
});

/**
 * The answer to the confirmed page's question, and then its optional name or few words
 * (pipeline/heard-from-page.ts). Registered before /:token so it isn't taken for a confirm link. Only from
 * this site's own page, and only with the ticket that page carried, which works once. The page after shows
 * the dashboard button again when the confirmed page had one, else a way to sign in.
 */
confirmRoutes.post("/heard-from", async (c) => {
  const body = await c.req.parseBody();
  const locale = askedLocale(body.lang) ?? requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const t = messagesFor(locale).page;
  const q = t.heardFrom;
  // The dashboard button's ticket, passed through untouched: random letters and digits, or nothing.
  const dashboard = typeof body.dash === "string" && /^[a-z0-9]{1,100}$/i.test(body.dash) ? body.dash : null;
  const next = dashboard
    ? dashboardButton(dashboard, locale)
    : `<div class="actions">${hasSessionCookie(c.req.header("cookie")) ? pageLink(t.openDashboard.button, urls.dashboard(c.env.APP_URL), true) : pageLink(t.openDashboard.signIn, urls.signIn(c.env.APP_URL), true)}</div>`;
  const page = (status: number, heading: string, html: string) => renderPage({ status, locale, title: q.title, heading, body: `${html}\n${next}` });
  const closed = () => page(400, q.expiredHeading, `<p>${escapeHtml(q.expiredBody)}</p>`);

  if (c.req.header("origin") !== new URL(c.env.APP_URL).origin) return closed();
  // Its own field name, so it's never taken for the dashboard button's ticket.
  const ticket = await spendHeardFromTicket(c.env, typeof body.hf === "string" ? body.hf : "");
  if (!ticket) return closed();

  if (ticket.step === "detail") {
    const detail = postedDetail(body.detail);
    await recordAddressDetail(c.env, ticket, detail);
    if (detail) alertHeardFrom(c.env, { name: `${maskEmail(ticket.email)} (no account)` }, ticket.source, detail);
    return page(200, q.thanks, detail ? `<p class="muted">${escapeHtml(q.saved)}: <strong>${escapeHtml(detail)}</strong></p>` : "");
  }

  const source = postedSource(body.source);
  if (!source) return closed();
  const at = await recordAddressAnswer(c.env, ticket.addressId, source);
  // Answered before (another tab of the same page): thanks, and nothing to add to it from here.
  if (at === null) return page(200, q.thanks, "");
  alertHeardFrom(c.env, { name: `${maskEmail(ticket.email)} (no account)` }, source, null);
  const detailTicket = await issueHeardFromTicket(c.env, { step: "detail", addressId: ticket.addressId, email: ticket.email, source, at }, HEARD_FROM_DETAIL_MINUTES);
  return page(200, q.thanks, heardFromExtra(locale, detailTicket, source, dashboard));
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
      body: `<p>${declinedBody(t, stoppedKinds(declined.formIds.length, declined.lists), declined.email)}</p>`,
    });
  }

  const confirmed = await confirmZeroSignup(c.env, token);
  if (!confirmed) return expired(c.env, token, chosen);
  c.executionCtx.waitUntil(deliverBacklog(c.env, confirmed.formIds).catch((error) => captureError(c.env, error, { where: "backlog delivery" })));
  // Only lists were waiting: nothing is on its way, the list is live.
  const list = confirmed.lists > 0 && confirmed.lists === confirmed.formIds.length;
  const done = list ? { ...t.confirmed, ...t.confirmedList } : t.confirmed;
  const next = await nextStep(c, confirmed.email, locale, list);
  // Extra help, never a reason for the page to fail: the form is confirmed already.
  const live = await goLive(c.env, confirmed.forms, locale).catch((error) => {
    c.executionCtx.waitUntil(captureError(c.env, error, { where: "go-live step" }));
    return "";
  });
  const ask = await heardFromAsk(c, { id: confirmed.addressId, email: confirmed.email }, locale, next.ticket);
  const res = renderPage({
    locale,
    title: done.title,
    heading: done.heading,
    body: `<p>${rich(done.body, { email: confirmed.email }, { email: strong(confirmed.email) })}</p>
${next.html}${live}${ask ? `\n${ask}` : ""}`,
  });
  if (next.cookie) res.headers.append("set-cookie", next.cookie);
  return res;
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
    const list = form.kind === "list";
    return renderPage({
      locale,
      title: t.resend.failedTitle,
      heading: t.resend.failedHeading,
      body: `<p>${escapeHtml(list ? t.resend.failedBodyList : t.resend.failedBody)}</p>
<div class="actions">${pageLink(list ? t.confirmedList.signIn : t.confirmed.signIn, urls.signIn(c.env.APP_URL), true)}</div>`,
    });
  }
  return renderPage({ locale, title: t.resend.title, heading: t.resend.heading, body: `<p>${escapeHtml(t.resend.body)}</p>` });
});
