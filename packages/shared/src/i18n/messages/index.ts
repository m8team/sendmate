import type { Locale } from "../locales";
import { en, type Messages } from "./en";

export type { Messages };

/** Every language's wording. Each file is typed as `Messages`, so a gap is a compile error. */
const CATALOGUE: Record<Locale, Messages> = {
  en,
  "zh-Hans": en,
  "zh-Hant": en,
  es: en,
  pt: en,
  fr: en,
  de: en,
  it: en,
  ru: en,
  ar: en,
  he: en,
  ja: en,
  ko: en,
  tr: en,
};

export const messagesFor = (locale: Locale): Messages => CATALOGUE[locale] ?? en;
