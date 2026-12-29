/**
 * The dashboard's wording in the reader's language.
 *
 *   import { t, locale } from '../i18n';
 *   t.inbox.empty                   a string
 *   t.inbox.selected({ n: 3 })      a function, for anything with values in it
 *
 * The catalogue for a language other than English is a script in the page's <head> (I18nHead.astro and
 * page/files.ts), which has run before this module does, so nothing renders in English first. Don't load it
 * here with a top-level await: Safari runs the modules that import this one without waiting for it.
 * Changing language reloads the page.
 *
 * Text in Astro markup is rendered in English at build time and marked for swapping:
 *
 *   <h1 data-t="signin.title">{en.signin.title}</h1>
 *   <input data-t-attr="placeholder:inbox.search" placeholder={en.inbox.search} />
 *   <p data-t-html="signin.note">…</p>      (catalogue strings with markup in them; ours, never user input)
 *
 * applyTranslations() swaps them; the layouts run it on load and after every client-side page swap.
 */
import { DEFAULT_LOCALE, intlTag, textDirection, type Locale } from '@sendm8/shared/i18n';
import { resolveLocale } from './locale';
import { en, type AppMessages } from './messages/en';

export type { AppMessages };
export { en };

declare global {
  /** Set by the language's script in the <head> (page/*.ts). */
  var sendm8Wording: { locale: Locale; messages: AppMessages } | undefined;
}

export const locale: Locale = resolveLocale();

// The dev server doesn't bundle, so there's no such script: wait for the wording there. Dropped from the build.
if (import.meta.env.DEV && typeof window !== 'undefined' && locale !== DEFAULT_LOCALE) {
  await import.meta.glob('./page/*.ts')[`./page/${locale}.ts`]?.();
}

/** A script that didn't load (a deploy mid-visit) shouldn't break the dashboard: English it is. */
export function wordingFor(l: Locale): AppMessages {
  const loaded = globalThis.sendm8Wording;
  return loaded?.locale === l ? loaded.messages : en;
}

export const t: AppMessages = wordingFor(locale);

/** For Intl formatters: dates, numbers, relative times. */
export const intlLocale = intlTag(locale);
export const dir = textDirection(locale);

function lookup(path: string): unknown {
  let node: unknown = t;
  for (const part of path.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

const text = (path: string): string | undefined => {
  const value = lookup(path);
  return typeof value === 'string' ? value : undefined;
};

/** Swaps marked Astro text for this language, and sets the page's language and direction. */
export function applyTranslations(root: ParentNode = document): void {
  if (root === document) {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }
  if (locale === DEFAULT_LOCALE) return;
  // Clones of a <template> (the rail's form list) should come out translated too.
  for (const tpl of root.querySelectorAll('template')) applyTranslations(tpl.content);
  for (const el of root.querySelectorAll<HTMLElement>('[data-t]')) {
    const value = text(el.dataset.t!);
    if (value !== undefined) el.textContent = value;
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-t-html]')) {
    const value = text(el.dataset.tHtml!);
    if (value !== undefined) el.innerHTML = value;
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-t-attr]')) {
    for (const pair of el.dataset.tAttr!.split(',')) {
      const [attr, path] = pair.split(':').map((s) => s.trim());
      const value = path ? text(path) : undefined;
      if (attr && value !== undefined) el.setAttribute(attr, value);
    }
  }
  const title = (document.querySelector('meta[name="t-title"]') as HTMLMetaElement | null)?.content;
  if (title) {
    const value = text(title);
    if (value !== undefined) document.title = `${value} · sendm8`;
  }
  if (root === document) document.dispatchEvent(new Event('sendm8:translated'));
}
