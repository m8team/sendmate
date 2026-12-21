/**
 * The rules behind the "How did you hear about sendm8?" dialog, apart from the component so they can be
 * tested. One tap on a choice saves the answer; what comes after (a name to tap, a few words) is an
 * optional extra that updates that same answer for HEARD_FROM_DETAIL_MINUTES, as the API allows.
 */
import { HEARD_FROM_DETAIL_MAX, HEARD_FROM_DETAIL_MINUTES, type HeardFrom } from '@sendm8/shared';
import { AI_NAMES } from '../../../lib/heardFrom';

export type HeardFromExtra = {
  /** Names to tap, for the AI answer; null for the others. */
  names: readonly string[] | null;
  /** Which label and placeholder the text box takes (keys of t.rack.heardFrom). */
  label: 'orTypeAnother' | 'anythingToAdd';
  placeholder: 'placeholderAi' | 'placeholderFriend' | 'placeholderOther';
};

/** What the dialog offers after an answer. */
export function extraFor(answer: HeardFrom): HeardFromExtra {
  if (answer === 'ai_tool' || answer === 'ai_assistant' || answer === 'ai_builder') return { names: AI_NAMES, label: 'orTypeAnother', placeholder: 'placeholderAi' };
  return { names: null, label: 'anythingToAdd', placeholder: answer === 'friend' ? 'placeholderFriend' : 'placeholderOther' };
}

/** Tapping the name already picked takes it off again. */
export const toggleName = (detail: string, name: string) => (detail === name ? '' : name);

/** The detail as it's sent: trimmed and capped like the API, empty for none. */
export const cleanDetail = (detail: string) => detail.trim().slice(0, HEARD_FROM_DETAIL_MAX);

/** Whether the detail can still be changed, `answeredAt` being when the answer was saved here. */
export const detailOpen = (answeredAt: number, now = Date.now()) => now - answeredAt < HEARD_FROM_DETAIL_MINUTES * 60_000;
