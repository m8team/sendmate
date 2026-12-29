/**
 * The address of each language's wording, built as a plain script with everything it needs inside it.
 *
 * I18nHead.astro writes the reader's one into the <head>, where the browser runs it before any module. The
 * modules used to wait for the wording themselves, with a top-level await. WebKit (Safari, and every browser
 * on an iPhone) starts a second importer without waiting for the first one's await, so the dashboard's
 * scripts died with `t` undefined in every language but English.
 *
 * `?worker&url` is Vite's way to bundle a file on its own and get its address; nothing here runs as a worker.
 */
import type { Locale } from '@sendm8/shared/i18n';

const files = import.meta.glob<string>(['./*.ts', '!./files.ts'], { query: '?worker&url', import: 'default', eager: true });

/** Empty on the dev server, which doesn't bundle: i18n/index.ts waits for the wording there instead. */
export const wordingFiles: Partial<Record<Locale, string>> = import.meta.env.DEV
  ? {}
  : Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(2, -3), url]));
