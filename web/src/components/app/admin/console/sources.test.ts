import { describe, expect, it } from 'vitest';
import { builtText, saidText, sourceFor, sourceKeys } from './sources';

describe('said and built with, in the admin', () => {
  it('says the answer short, old AI answers as the one AI answer', () => {
    expect(saidText({ heardFrom: 'ai_tool', heardFromDetail: 'Muse' })).toBe('AI tool / Muse');
    expect(saidText({ heardFrom: 'ai_builder', heardFromDetail: null })).toBe('AI tool');
    expect(saidText({ heardFrom: 'friend', heardFromDetail: 'Sam' })).toBe('friend or colleague / Sam');
    expect(saidText({ heardFrom: 'github', heardFromDetail: null })).toBe('GitHub');
    expect(saidText({ heardFrom: 'skipped', heardFromDetail: null })).toBe('Skipped');
    expect(saidText({ heardFrom: null, heardFromDetail: null })).toBe('');
    expect(saidText(undefined)).toBe('');
  });

  it('lists the tools, most forms first, saying which are only likely', () => {
    expect(
      builtText({
        builtWith: [
          { tool: 'Muse', likely: true, forms: 2 },
          { tool: 'Lovable', likely: false, forms: 1 },
        ],
      }),
    ).toBe('Muse (likely) · 2 forms, Lovable');
    expect(builtText({ builtWith: [] })).toBe('');
    expect(builtText(undefined)).toBe('');
  });

  it('asks once per account and per no-account owner, and finds each row its info', () => {
    const rows = [
      { userId: 'u1', owner: 'a@x.com' },
      { userId: 'u1', owner: 'a@x.com' },
      { userId: null, owner: 'Kim@Example.com' },
      { userId: null, owner: null },
    ];
    expect(sourceKeys(rows)).toEqual({ users: ['u1'], owners: ['kim@example.com'] });
    const info = { heardFrom: 'search', heardFromDetail: null, builtWith: [] };
    const sources = { users: { u1: info }, owners: { 'kim@example.com': info } };
    expect(sourceFor(sources, rows[0]!)).toBe(info);
    expect(sourceFor(sources, rows[2]!)).toBe(info);
    expect(sourceFor(sources, rows[3]!)).toBeUndefined();
    expect(sourceFor(null, rows[0]!)).toBeUndefined();
  });
});
