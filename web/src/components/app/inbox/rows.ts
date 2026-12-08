/** Pure helpers for the submission list: row chips, ordering, keyboard movement and bulk copy. */
import type { Submission } from '../../../lib/api/types';
import { t } from '../../../i18n';

/** Bulk "not spam" delivers at most this many never-delivered submissions per call (API rule). */
export const BULK_RESCUE_MAX = 25;

export const byNewest = (a: Submission, b: Submission) => b.createdAt - a.createdAt || b.id.localeCompare(a.id);

export const plural = (n: number) => t.inbox.submissions({ n });

export type ChipTone = 'chip-spam' | 'chip-held';

/** The one status chip a row shows, most important first. */
export function rowChip(s: Submission): { text: string; cls: ChipTone } | null {
  const r = t.inbox.row;
  if (s.status === 'spam') return { text: r.chipSpam({ score: s.spamScore.toFixed(2) }), cls: 'chip-spam' };
  if (s.status === 'held') return { text: r.chipHeld, cls: 'chip-held' };
  if (s.status === 'pending_challenge') return { text: r.chipCaptcha, cls: 'chip-held' };
  if (s.deliveries.some((d) => d.status === 'failed')) return { text: r.chipFailed, cls: 'chip-held' };
  if (s.deliveries.some((d) => d.status === 'retrying')) return { text: r.chipRetrying, cls: 'chip-held' };
  return null;
}

/**
 * Where j/k (or the arrows) land: one step from the active row, clamped to the list.
 * With nothing active, down starts at the top and up at the bottom. -1 for an empty list.
 */
export function stepIndex(ids: string[], activeId: string | null, delta: number) {
  if (!ids.length) return -1;
  const from = activeId && ids.includes(activeId) ? ids.indexOf(activeId) : -1;
  return from === -1 ? (delta > 0 ? 0 : ids.length - 1) : Math.min(ids.length - 1, Math.max(0, from + delta));
}

/**
 * Toast after bulk "not spam": how many went back, how many got queued, and what was left out.
 * `heldNote` is a sentence to add at the end (with its leading space), or ''.
 */
export function rescueMessage(n: number, undelivered: number, heldNote: string) {
  const a = t.inbox.actions;
  const queued = Math.min(undelivered, BULK_RESCUE_MAX);
  const moved = queued ? a.rescuedNQueued({ n, queued }) : a.rescuedN({ n });
  return `${moved}${undelivered > BULK_RESCUE_MAX ? ` ${a.rescueCapped({ max: BULK_RESCUE_MAX })}` : ''}${heldNote}`;
}

/** Toast after "Retry now". */
export function retryMessage(failed: number) {
  return failed ? t.inbox.journey.retryStillFailed({ n: failed }) : t.inbox.journey.retryAllWent;
}
