import { describe, expect, it } from 'vitest';
import { HEARD_FROM_AI_NAMES, HEARD_FROM_CHOICES as CHOICES, HEARD_FROM_SOURCES } from '@sendm8/shared';
import { AI_NAMES, HEARD_FROM_CHOICES, HEARD_FROM_LABELS, heardFromLabel, sourceShares } from './heardFrom';

describe('heard from', () => {
  it('offers the shared choices, one AI answer among them, each with a label', () => {
    expect(HEARD_FROM_CHOICES.map((c) => c.value)).toEqual([...CHOICES]);
    expect(HEARD_FROM_CHOICES.filter((c) => c.value.startsWith('ai_')).map((c) => c.value)).toEqual(['ai_tool']);
    for (const c of HEARD_FROM_CHOICES) expect(c.label.length).toBeGreaterThan(3);
    expect(HEARD_FROM_LABELS.skipped).toBe('Skipped the question');
    // Every choice is one the API takes, and the API still takes the two old AI answers.
    for (const c of CHOICES) expect(HEARD_FROM_SOURCES).toContain(c);
    expect(HEARD_FROM_SOURCES).toEqual(expect.arrayContaining(['ai_assistant', 'ai_builder']));
  });

  it('has one row of AI names, the same as the confirmed page, short enough for a phone', () => {
    expect(AI_NAMES).toEqual([...HEARD_FROM_AI_NAMES]);
    expect(new Set(AI_NAMES).size).toBe(AI_NAMES.length);
    expect(AI_NAMES.length).toBeLessThanOrEqual(12);
    for (const name of AI_NAMES) expect(name.length).toBeLessThanOrEqual(9);
  });

  it('reads the old AI answers as the one AI answer', () => {
    expect(heardFromLabel('ai_assistant')).toBe('An AI tool (ChatGPT, Claude, Lovable…)');
    expect(heardFromLabel('ai_builder')).toBe(heardFromLabel('ai_tool'));
    expect(heardFromLabel('github')).toBe('GitHub');
    expect(heardFromLabel('something-new')).toBe('something-new');
  });

  it('works out shares of real answers, leaving skips out and counting the three AI answers as one', () => {
    expect(
      sourceShares([
        { source: 'ai_assistant', count: 2 },
        { source: 'skipped', count: 5 },
        { source: 'github', count: 1 },
        { source: 'ai_builder', count: 1 },
      ]),
    ).toEqual([
      { source: 'ai_tool', count: 3, label: 'An AI tool (ChatGPT, Claude, Lovable…)', pct: 75, split: { tool: 0, assistant: 2, builder: 1 } },
      { source: 'github', count: 1, label: 'GitHub', pct: 25 },
    ]);
    // Only the new answer: no split to show.
    expect(sourceShares([{ source: 'ai_tool', count: 2 }])).toEqual([{ source: 'ai_tool', count: 2, label: 'An AI tool (ChatGPT, Claude, Lovable…)', pct: 100 }]);
    expect(sourceShares([{ source: 'skipped', count: 2 }])).toEqual([]);
  });
});
