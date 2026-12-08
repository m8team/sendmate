/**
 * The dashboard's wording in the reader's language.
 *
 *   import { t, locale } from '../i18n';
 *   t.inbox.empty                   a string
 *   t.inbox.selected({ n: 3 })      a function, for anything with values in it
 *
 * The catalogue for a language other than English is a separate chunk, loaded by this module's
 * top-level await: every module that imports it (each Vue island, each page script) waits until the
 * wording is here, so nothing renders in English first. Changing language reloads the page.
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

const loaders = import.meta.glob<{ messages: AppMessages }>('./messages/*/index.ts');

export const locale: Locale = resolveLocale();

async function load(l: Locale): Promise<AppMessages> {
  if (l === DEFAULT_LOCALE) return en;
  const loader = loaders[`./messages/${l}/index.ts`];
  if (!loader) return en;
  try {
    return (await loader()).messages;
  } catch {
    // A chunk that won't load (a deploy mid-visit) shouldn't break the dashboard: English it is.
    return en;
  }
}

export const t: AppMessages = await load(locale);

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
