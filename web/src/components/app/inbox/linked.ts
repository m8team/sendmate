/**
 * Email links open one submission: "View submission" goes to the form's inbox with `?submission=<id>`
 * (worker/src/lib/urls.ts). No DOM; the API call is passed in.
 */
import type { SubmissionDto } from '@sendm8/shared';
import { ApiRequestError } from '../../../lib/api/client';
import { friendlyError } from '../../../lib/api/errors';
import { t } from '../../../i18n';

/** The submission a link asked for, or null. */
export function submissionFromSearch(search: string): string | null {
  return new URLSearchParams(search).get('submission')?.trim() || null;
}

export type Linked = { found: 'loaded' } | { found: 'fetched'; dto: SubmissionDto } | { found: 'none'; note: string };

/**
 * Where the linked submission is: in the page already loaded, fetched on its own (it's older than that
 * page, or in another folder), or nowhere this inbox can show it, with a note that says why.
 */
export async function locateLinked(
  id: string,
  formId: string,
  isLoaded: (id: string) => boolean,
  fetch: (id: string) => Promise<SubmissionDto>,
): Promise<Linked> {
  if (isLoaded(id)) return { found: 'loaded' };
  try {
    const dto = await fetch(id);
    // Another of the owner's forms: this inbox can't show it, so say it's not here, as for a deleted one.
    if (dto.formId !== formId) throw new ApiRequestError(404, 'not_found', 'Submission not found.');
    return { found: 'fetched', dto };
  } catch (err) {
    return { found: 'none', note: t.inbox.list.openLinkFailed({ reason: friendlyError(err) }) };
  }
}
