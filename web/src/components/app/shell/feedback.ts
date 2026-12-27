/**
 * Pure logic for the rail's "Send feedback" dialog (FeedbackDialog.vue), which "Need more?" beside a limit
 * (NeedMore.vue) opens too, with its own two questions: whether this dashboard offers it, exactly what it
 * posts, and what a failed post means. What the dialog shows under "What's sent" is built from
 * feedbackPayload() itself, so nothing can be posted that isn't shown.
 *
 * The choices under "Need more?" are saved to our own API as they're tapped (api.needMoreAnswer). They're posted
 * here only along with a message, so whoever reads it sees what it's about.
 */
import type { NeedMoreAnswer } from '@sendm8/shared';
import { LIMITS } from '../../../config/limits';

/** `more` is "Need more?": something to add to the extras they'd want, and whether they'd pay. */
export type FeedbackKind = 'bug' | 'feature' | 'more';

/** The subject line the team sees for each kind. English on purpose: it's for the team, not the sender. */
export const FEEDBACK_SUBJECTS: Record<FeedbackKind, string> = { bug: 'Bug report', feature: 'Feature request', more: 'Need more' };

/** "Need more?" fires this on window; the dialog in the rail opens with its two questions. */
export const NEED_MORE = 'sendm8:need-more';
export interface NeedMoreDetail {
  /** The link that was pressed: focus goes back to it when the dialog closes. */
  opener: HTMLElement | null;
}

/**
 * The longest message, in the characters a textarea's maxlength counts (UTF-16 code units). The endpoint
 * refuses a field over maxFieldValueBytes of UTF-8, and one such unit takes at most 3 bytes, so any
 * message this long fits, in any script.
 */
export const FEEDBACK_MESSAGE_MAX = Math.min(3000, Math.floor(LIMITS.maxFieldValueBytes / 3));

/**
 * The endpoint to post to, or null when this dashboard doesn't offer feedback: nothing configured
 * (site.feedbackEndpoint), not an http(s) URL, or a form on another site. The last rule is what keeps a
 * self-hosted copy built from this repo, which still names sendm8.com's form, from sending its users'
 * feedback to sendm8.com: it only works on the instance that hosts the form.
 */
export function feedbackEndpoint(configured: string, origin: string): string | null {
  if (!configured.trim()) return null;
  let url: URL;
  try {
    url = new URL(configured.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  return url.origin === origin ? url.href : null;
}

/**
 * The page they were on, for a bug's context: the path only (no query or #fragment, which can carry ids
 * and tokens), with the form or list id replaced, since that id belongs to their account.
 */
export function feedbackPage(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] || '/';
  return path.replace(/^(\/app\/(?:forms|lists)\/)[^/]+/, '$1[id]');
}

export interface FeedbackContext {
  /** feedbackPage(location.pathname) */
  page: string;
  /** The dashboard's language, e.g. `fr`. */
  language: string;
  /** navigator.userAgent. The request carries it anyway; this way it's in the message they can see. */
  browser: string;
}

export interface FeedbackDraft {
  kind: FeedbackKind;
  message: string;
  /** `more` only: the choices they tapped. Left out where there are none, and for the other kinds. */
  answer?: NeedMoreAnswer;
  /** The account's address, or null to send without one. */
  replyTo: string | null;
  context: FeedbackContext;
}

/** Everything that's posted, field by field, in the order the dialog lists it. */
export interface FeedbackPayload {
  kind: FeedbackKind;
  message: string;
  wants?: string;
  would_pay?: string;
  _subject: string;
  _replyto?: string;
  page: string;
  language: string;
  browser: string;
}

export function feedbackPayload(draft: FeedbackDraft): FeedbackPayload {
  const answer = draft.kind === 'more' ? draft.answer : undefined;
  return {
    kind: draft.kind,
    message: draft.message.trim(),
    ...(answer?.wants.length ? { wants: answer.wants.join(', ') } : {}),
    ...(answer?.pay ? { would_pay: answer.pay } : {}),
    _subject: FEEDBACK_SUBJECTS[draft.kind],
    ...(draft.replyTo ? { _replyto: draft.replyTo } : {}),
    page: draft.context.page,
    language: draft.context.language,
    browser: draft.context.browser,
  };
}

/** Why a post failed, in the terms the dialog explains it in. */
export type FeedbackFailure = 'rate_limited' | 'offline' | 'refused';

/** A response from the endpoint (or none: status null when the request never got an answer). */
export function feedbackFailure(status: number | null, code?: string): FeedbackFailure {
  if (status === null) return 'offline';
  if (status === 429 || code === 'rate_limited') return 'rate_limited';
  return 'refused';
}

export type FeedbackResult = { ok: true } | { ok: false; failure: FeedbackFailure };

/**
 * Posts it as JSON. No cookies (the endpoint doesn't need the session) and no Referer (the full address
 * of the page could carry a query string), so the request holds what the dialog shows, plus what every
 * browser request carries.
 */
export async function sendFeedback(endpoint: string, payload: FeedbackPayload, fetcher: typeof fetch = fetch): Promise<FeedbackResult> {
  let res: Response;
  try {
    res = await fetcher(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    return { ok: false, failure: 'offline' };
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: { code?: string } } | null;
  if (res.ok && body?.ok === true) return { ok: true };
  return { ok: false, failure: feedbackFailure(res.status, body?.error?.code) };
}
