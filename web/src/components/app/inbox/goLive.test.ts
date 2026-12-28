import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goLiveHtml, goLivePrompt } from '@sendm8/shared';
import { goLiveDismissed, IN_USE, needsGoLive, rememberGoLiveDismissed } from './goLive';

const counts = (inbox: number) => ({ inbox, spam: 0, spamThisWeek: 0, held: 0, starred: 0, total: inbox });
const form = { kind: 'form' as const, liveSite: null, serverPosts: false, flag: null, counts: counts(1) };

describe('the go-live notice', () => {
  it('shows only while no website has sent the form a message', () => {
    expect(needsGoLive(form)).toBe(true);
    expect(needsGoLive({ ...form, counts: null })).toBe(true);
    expect(needsGoLive({ ...form, liveSite: 'bakery.com' })).toBe(false);
    // The reply to a settings change doesn't say.
    expect(needsGoLive({ ...form, liveSite: undefined })).toBe(false);
  });

  it('leaves out lists, flagged forms, ones a server posts to, and ones plainly in use', () => {
    expect(needsGoLive({ ...form, kind: 'list' })).toBe(false);
    expect(needsGoLive({ ...form, flag: 'phishing' })).toBe(false);
    expect(needsGoLive({ ...form, serverPosts: true })).toBe(false);
    expect(needsGoLive({ ...form, counts: counts(IN_USE) })).toBe(false);
  });

  describe('once closed', () => {
    beforeEach(() => {
      const data = new Map<string, string>();
      vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('stays closed for that form only', () => {
      expect(goLiveDismissed('abc')).toBe(false);
      rememberGoLiveDismissed('abc');
      expect(goLiveDismissed('abc')).toBe(true);
      expect(goLiveDismissed('xyz')).toBe(false);
    });

    it('copes with storage being blocked', () => {
      vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
      expect(() => rememberGoLiveDismissed('abc')).not.toThrow();
      expect(goLiveDismissed('abc')).toBe(false);
    });
  });

  it('copies the form’s own address, on the deployment it belongs to', () => {
    const endpoint = 'https://forms.example.org/f/k3x9q2m7ab';
    expect(goLivePrompt(endpoint)).toContain(endpoint);
    expect(goLivePrompt(endpoint)).toContain('https://forms.example.org/setup.md');
    expect(goLiveHtml(endpoint)).toContain(`action="${endpoint}"`);
  });
});
