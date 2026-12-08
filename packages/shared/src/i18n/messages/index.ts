import type { Locale } from "../locales";
import { ar } from "./ar";
import { de } from "./de";
import { en, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { he } from "./he";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";
import { zhHans } from "./zh-Hans";
import { zhHant } from "./zh-Hant";

export type { Messages };

/** Every language's wording. Each file is typed as `Messages`, so a gap is a compile error. */
const CATALOGUE: Record<Locale, Messages> = {
  en,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
  es,
  pt,
  fr,
  de,
  it,
  ru,
  ar,
  he,
  ja,
  ko,
  tr,
};

export const messagesFor = (locale: Locale): Messages => CATALOGUE[locale] ?? en;
