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
import { codeAccount } from "../pipeline/code-account";
import { issueTicket, OPEN_DASHBOARD_PATH, spendTicket, ticketCookie, ticketCookieFrom } from "../pipeline/open-dashboard";
import { signInAsKnownAddress } from "../pipeline/sign-in-code";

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
async function nextStep(c: Context<AppEnv>, email: string, locale: Locale, list: boolean): Promise<{ html: string; cookie?: string }> {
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
  };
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

  const res = new Response(null, { status: 303, headers: { location: urls.dashboard(c.env.APP_URL), "cache-control": "no-store" } });
  for (const cookie of signedIn?.headers.getSetCookie() ?? []) res.headers.append("set-cookie", cookie);
  res.headers.append("set-cookie", ticketCookie(c.req.url, "", 0));
  // The marker the static pages read to say "Dashboard", set alongside the session as /api does.
  return syncHint(c.req.raw, res);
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
  const res = renderPage({
    locale,
    title: done.title,
    heading: done.heading,
    body: `<p>${rich(done.body, { email: confirmed.email }, { email: strong(confirmed.email) })}</p>
${next.html}`,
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
