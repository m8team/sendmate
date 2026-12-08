/**
 * Keeps this browser's language and the account's in step, once /api/me has said which the account
 * has. Returns true when it's reloading the page into the account's language.
 */
import type { MeDto } from '@sendm8/shared';
import { api } from '../lib/api/endpoints';
import { locale } from './index';
import { saveLocale } from './locale';

const RELOADED = 'sendm8:locale-reloaded';

export function syncAccountLocale(me: MeDto): boolean {
  // First visit since languages arrived: the account takes the language this browser reads.
  if (me.locale === null) {
    api.setLocale(locale).catch(() => {});
    return false;
  }
  if (me.locale === locale) return false;
  // A link that asked for a language (?lang=) wins for this page; the account's setting stays as it is.
  if (new URLSearchParams(location.search).has('lang')) return false;
  saveLocale(me.locale);
  // Once per tab, so a storage that won't keep the choice can't reload forever.
  try {
    if (sessionStorage.getItem(RELOADED)) return false;
    sessionStorage.setItem(RELOADED, '1');
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** The language menu: saves the choice to the account (so emails follow) and reloads in it. */
export async function chooseLocale(next: typeof locale): Promise<void> {
  saveLocale(next);
  await api.setLocale(next).catch(() => {});
  location.reload();
}
