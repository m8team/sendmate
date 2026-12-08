/**
 * Which language the dashboard is in. Kept free of the catalogues so the inline head script and the
 * loader agree on one rule:
 *
 *   ?lang= in the address (a link that names one) → the choice saved in this browser → the browser's
 *   own languages → English.
 *
 * Signed-in pages then reconcile it with the account's saved language (see sync.ts).
 */
import { DEFAULT_LOCALE, fromLanguages, isLocale, matchLocale, type Locale } from '@sendm8/shared/i18n';

export const STORAGE_KEY = 'sendm8:locale';

export function readSaved(): Locale | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isLocale(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Private mode: the choice lasts this page only, and the account's setting still holds.
  }
}

export function resolveLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  const asked = matchLocale(new URLSearchParams(location.search).get('lang') ?? '');
  if (asked) {
    saveLocale(asked);
    return asked;
  }
  return readSaved() ?? fromLanguages(navigator.languages?.length ? navigator.languages : [navigator.language]) ?? DEFAULT_LOCALE;
}
