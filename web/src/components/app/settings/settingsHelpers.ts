/** Small pure helpers for the settings panels: snippets, usage maths and status copy. */
import type { FormKind, FormStatus, NotifyMode } from '../../../lib/api/types';
import { intlLocale, t } from '../../../i18n';

/** Escapes user data before it goes into a catalogue string rendered as HTML. */
export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** User data in bold, for catalogue strings rendered as HTML. */
export const bold = (s: string) => `<b>${escapeHtml(s)}</b>`;

/** A count in the reader's number format: 1,234. */
export const formatCount = (n: number) => n.toLocaleString(intlLocale);

/** The hidden `_subject` field people paste into their form. */
export const subjectSnippet = (formName: string) => `<input type="hidden" name="_subject" value="New message from ${formName}">`;

/** The hidden honeypot input, using the custom name when there is one. */
export const honeypotSnippet = (field: string) =>
  `<input type="text" name="${field.trim() || '_gotcha'}" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">`;

const RISKY = /pass(word|wd)?|cvv|cvc|card.?number|ssn|seed.?phrase|mnemonic|pin$/i;

/** Field names the phishing guard holds submissions for. */
export const riskyFields = (names: string[] | null) => (names ?? []).filter((f) => RISKY.test(f));

/** True when a form has a field we can use as the notification's Reply-To. */
export const hasReplyToField = (names: string[] | null) => names?.some((f) => f === 'email' || f === 'replyto');

/** Whole-number percentage of a daily cap, clamped to 100 (a zero cap counts as one). */
export const usagePct = (used: number, limit: number) => Math.min(100, Math.round((used / Math.max(1, limit)) * 100));

/** "1 submission" / "1,234 submissions", or '' before the counts have loaded. */
export function submissionsLabel(total: number | undefined) {
  if (total === undefined) return '';
  return t.settings.submissions({ n: total, count: formatCount(total) });
}

/** The Danger zone's wording for a form, or for a list where it differs. */
export const dangerWords = (kind: FormKind) => (kind === 'list' ? t.lists.danger : t.settings.danger);

/** The tag next to "Pause form" / "Resume form". */
export function statusTag(status: FormStatus, kind: FormKind = 'form'): { cls: string; text: string } {
  if (status === 'paused') return { cls: 'tag tag-warn', text: t.settings.danger.tagPaused };
  if (status === 'active') return { cls: 'tag tag-ok', text: dangerWords(kind).tagActive };
  return { cls: 'tag tag-plain', text: status === 'disabled' ? t.settings.danger.tagDisabled : t.settings.danger.tagPending };
}

/** Pending and disabled forms can't be paused or resumed from settings. */
export const statusLocked = (status: FormStatus) => status === 'pending_confirmation' || status === 'disabled';

export function pauseDescription(status: FormStatus, kind: FormKind = 'form') {
  const words = dangerWords(kind);
  if (statusLocked(status)) return words.locked;
  return status === 'paused' ? words.pausedDesc : words.activeDesc;
}

/**
 * A list's "Daily summary email" switch as a notify mode. A list sends its summary for any mode but
 * "off", so switching it back on restores the saved mode, or "digest" when that was "off" too.
 */
export const listSummaryMode = (on: boolean, saved: NotifyMode): NotifyMode => (!on ? 'off' : saved === 'off' ? 'digest' : saved);
