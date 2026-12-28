import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const source = readFileSync(new URL('./stuck-files.js', import.meta.url), 'utf8');
const ORIGIN = 'https://sendm8.com';
const file = (name: string) => `${ORIGIN}/_astro/${name}`;

/** What the browser has kept for a file, and what the server would say now. */
type Files = Record<string, { kept?: number; server: number | (() => number); body?: string }>;

function page(files: Files, opts: { named?: string[]; session?: Map<string, string> | null } = {}) {
  const listeners: Record<string, ((e: unknown) => void)[]> = {};
  const on = { addEventListener: (type: string, fn: (e: unknown) => void) => (listeners[type] ??= []).push(fn) };
  const session = opts.session === undefined ? new Map<string, string>() : opts.session;
  const reload = vi.fn();
  const fetched = vi.fn(async (url: string, init?: { cache?: string }) => {
    const f = files[url.split('/').pop()!] ?? { server: 404 };
    const now = () => (typeof f.server === 'function' ? f.server() : f.server);
    if (init?.cache === 'reload' || f.kept === undefined) f.kept = now();
    return { ok: f.kept === 200, text: async () => f.body ?? '' };
  });
  const sessionStorage = {
    getItem: (k: string) => {
      if (!session) throw new Error('blocked');
      return session.get(k) ?? null;
    },
    setItem: (k: string, v: string) => session!.set(k, v),
  };
  const document = { ...on, querySelectorAll: () => (opts.named ?? ['Page.a1.js']).map((n) => ({ getAttribute: (a: string) => (a === 'component-url' ? `/_astro/${n}` : null) })) };
  const location = { href: `${ORIGIN}/app/`, origin: ORIGIN, reload };
  const performance = { getEntriesByType: () => [{ name: `${file('Page.a1.js')}?astro-retry=1` }, { name: 'https://elsewhere.com/_astro/x.js' }] };
  new Function('window', 'document', 'location', 'sessionStorage', 'performance', 'fetch', source)(on, document, location, sessionStorage, performance, fetched);
  return { fire: (type: string, event: unknown = {}) => listeners[type]!.forEach((fn) => fn(event)), reload, fetched, session };
}

const settle = () => vi.advanceTimersByTimeAsync(60_000);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('a page whose build file failed to load', () => {
  it('replaces a kept 404, even one behind an import the page never reached, and reloads once', async () => {
    const files: Files = {
      'Page.a1.js': { kept: 404, server: 200, body: 'import"./deep.b2.js";import(`./lang.c3.js`)' },
      'deep.b2.js': { kept: 404, server: 200 },
      'lang.c3.js': { kept: 200, server: 200 },
    };
    const p = page(files);
    p.fire('astro:hydration-error');
    p.fire('astro:hydration-error');
    await settle();
    expect(Object.values(files).map((f) => f.kept)).toEqual([200, 200, 200]);
    expect(p.reload).toHaveBeenCalledTimes(1);
    expect(p.fetched.mock.calls.every(([url]) => url.startsWith(`${ORIGIN}/_astro/`))).toBe(true);
  });

  it('waits for a file the deploy hasn’t brought here yet', async () => {
    let asked = 0;
    const p = page({ 'Page.a1.js': { server: () => (++asked > 4 ? 200 : 404) } });
    p.fire('vite:preloadError');
    await vi.advanceTimersByTimeAsync(1000);
    expect(p.reload).not.toHaveBeenCalled();
    await settle();
    expect(p.reload).toHaveBeenCalledTimes(1);
  });

  it('reloads for a page from before the deploy, but never in a loop', async () => {
    const session = new Map<string, string>();
    for (const reloads of [1, 1, 0, 0]) {
      const p = page({ 'Page.a1.js': { server: 404 } }, { session });
      p.fire('astro:hydration-error');
      await settle();
      expect(p.reload).toHaveBeenCalledTimes(reloads);
    }
  });

  it('leaves the page alone when no file is missing, someone has typed, or storage is blocked', async () => {
    const fine = page({ 'Page.a1.js': { server: 200 } });
    fine.fire('astro:hydration-error');
    const typed = page({ 'Page.a1.js': { kept: 404, server: 200 } });
    typed.fire('input');
    typed.fire('astro:hydration-error');
    const blocked = page({ 'Page.a1.js': { kept: 404, server: 200 } }, { session: null });
    blocked.fire('astro:hydration-error');
    await settle();
    for (const p of [fine, typed, blocked]) expect(p.reload).not.toHaveBeenCalled();
  });

  it('acts on a failed script or stylesheet of ours, not on other errors', async () => {
    const el = (attrs: Record<string, string>) => ({ target: { getAttribute: (a: string) => attrs[a] ?? null } });
    const p = page({ 'Page.a1.js': { kept: 404, server: 200 } });
    p.fire('error', el({ src: 'https://static.cloudflareinsights.com/beacon.min.js' }));
    p.fire('error', el({ src: '/favicon.svg' }));
    p.fire('error', { target: {} });
    await settle();
    expect(p.fetched).not.toHaveBeenCalled();
    p.fire('error', el({ href: '/_astro/index.d4.css' }));
    await settle();
    expect(p.reload).toHaveBeenCalledTimes(1);
  });
});

it('nothing is kept without checking: these headers go on errors too', () => {
  const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  expect(headers).not.toMatch(/^\s*cache-control\s*:.*(immutable|max-age=[1-9])/im);
});

it('can be put inside a script tag', () => {
  expect(source).not.toMatch(/<\/script|<!--/i);
});
