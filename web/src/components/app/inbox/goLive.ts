/** Whether a form's inbox says how to put the form on a website, and remembering when its owner closed that. */
import type { Form } from '../../../lib/api/types';

/** A form with this many messages is in use, even if its site hides its address or an app sends them. */
export const IN_USE = 10;

const KEY = (formId: string) => `sendm8-golive-v1:${formId}`;

/**
 * Only once the API has said no message came from a website: an older reply that doesn't say shows
 * nothing. Not for a form the owner's own server or app posts to, which never has a website.
 */
export function needsGoLive(form: Pick<Form, 'kind' | 'liveSite' | 'serverPosts' | 'flag' | 'counts'>): boolean {
  return form.kind === 'form' && form.liveSite === null && !form.serverPosts && !form.flag && (form.counts?.inbox ?? 0) < IN_USE;
}

export function goLiveDismissed(formId: string): boolean {
  try {
    return localStorage.getItem(KEY(formId)) !== null;
  } catch {
    return false;
  }
}

export function rememberGoLiveDismissed(formId: string) {
  try {
    localStorage.setItem(KEY(formId), '1');
  } catch {
    /* storage blocked: it comes back next time */
  }
}
