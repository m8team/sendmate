import { describe, expect, it, vi } from 'vitest';
import type { SubmissionDto } from '@sendm8/shared';
import { ApiRequestError } from '../../../lib/api/client';
import { locateLinked, submissionFromSearch } from './linked';

const dto = (over: Partial<SubmissionDto> = {}) => ({ id: 's1', formId: 'f1', status: 'ok', createdAt: 1, ...over }) as SubmissionDto;

describe('the submission an email links to', () => {
  it('reads the id from the link', () => {
    expect(submissionFromSearch('?submission=01hxyz')).toBe('01hxyz');
    expect(submissionFromSearch('?folder=spam&submission=01hxyz')).toBe('01hxyz');
    expect(submissionFromSearch('?submission=')).toBeNull();
    expect(submissionFromSearch('?folder=spam')).toBeNull();
    expect(submissionFromSearch('')).toBeNull();
  });

  it('uses the loaded copy when the first page has it', async () => {
    const fetch = vi.fn();
    expect(await locateLinked('s1', 'f1', () => true, fetch)).toEqual({ found: 'loaded' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fetches one that is older than the loaded page', async () => {
    const fetch = vi.fn().mockResolvedValue(dto());
    expect(await locateLinked('s1', 'f1', () => false, fetch)).toEqual({ found: 'fetched', dto: dto() });
    expect(fetch).toHaveBeenCalledWith('s1');
  });

  it('says a deleted or unknown one is not here any more', async () => {
    const fetch = vi.fn().mockRejectedValue(new ApiRequestError(404, 'not_found', 'Submission not found.'));
    expect(await locateLinked('gone', 'f1', () => false, fetch)).toEqual({
      found: 'none',
      note: 'Couldn’t open the linked submission: That’s not here any more. It may have been deleted.',
    });
  });

  it('treats a submission from another form as not here', async () => {
    const fetch = vi.fn().mockResolvedValue(dto({ formId: 'f2' }));
    expect(await locateLinked('s1', 'f1', () => false, fetch)).toEqual({
      found: 'none',
      note: 'Couldn’t open the linked submission: That’s not here any more. It may have been deleted.',
    });
  });

  it('says why when the fetch fails for another reason', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const result = await locateLinked('s1', 'f1', () => false, fetch);
    expect(result.found).toBe('none');
    expect(result.found === 'none' && result.note.startsWith('Couldn’t open the linked submission: ')).toBe(true);
  });
});
