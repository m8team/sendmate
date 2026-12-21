import { describe, expect, it } from 'vitest';
import { HEARD_FROM_AI_NAMES, HEARD_FROM_DETAIL_MAX, HEARD_FROM_DETAIL_MINUTES } from '@sendm8/shared';
import { cleanDetail, detailOpen, extraFor, toggleName } from './heardFromFlow';

describe('the heard-from dialog after one tap', () => {
  it('offers the AI names only under the AI answer, old or new', () => {
    for (const answer of ['ai_tool', 'ai_assistant', 'ai_builder'] as const) {
      expect(extraFor(answer)).toEqual({ names: [...HEARD_FROM_AI_NAMES], label: 'orTypeAnother', placeholder: 'placeholderAi' });
    }
    expect(extraFor('friend')).toEqual({ names: null, label: 'anythingToAdd', placeholder: 'placeholderFriend' });
    expect(extraFor('search')).toEqual({ names: null, label: 'anythingToAdd', placeholder: 'placeholderOther' });
  });

  it('picks a name, and takes it off when tapped again', () => {
    expect(toggleName('', 'Muse')).toBe('Muse');
    expect(toggleName('Claude', 'Muse')).toBe('Muse');
    expect(toggleName('Muse', 'Muse')).toBe('');
  });

  it('trims and caps the words like the API does', () => {
    expect(cleanDetail('  my sister  ')).toBe('my sister');
    expect(cleanDetail('x'.repeat(HEARD_FROM_DETAIL_MAX + 20))).toHaveLength(HEARD_FROM_DETAIL_MAX);
  });

  it('lets the words change for a few minutes after answering, then not', () => {
    const at = 1_000_000;
    expect(detailOpen(at, at)).toBe(true);
    expect(detailOpen(at, at + HEARD_FROM_DETAIL_MINUTES * 60_000 - 1)).toBe(true);
    expect(detailOpen(at, at + HEARD_FROM_DETAIL_MINUTES * 60_000)).toBe(false);
  });
});
