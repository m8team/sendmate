/**
 * The languages sendm8 writes to form owners and their visitors in. The dashboard and the marketing site
 * stay in English; these cover what an owner who never signs in sees (emails, the confirm pages) and what a
 * site's visitors see (the thank-you page, the captcha check, error messages).
 *
 * To add a language: add its tag here, write messages/<tag>.ts against the English catalog's type, and add
 * it to the catalogue in messages/index.ts. The compiler lists anything missing.
 */
export const LOCALES = ["en", "zh-Hans", "zh-Hant", "es", "pt", "fr", "de", "it", "ru", "ar", "he", "ja", "ko", "tr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

const RTL: ReadonlySet<Locale> = new Set(["ar", "he"]);
export const textDirection = (locale: Locale): "ltr" | "rtl" => (RTL.has(locale) ? "rtl" : "ltr");

export const isLocale = (value: unknown): value is Locale => typeof value === "string" && (LOCALES as readonly string[]).includes(value);

/**
 * A BCP 47 tag ("zh-TW", "pt-BR", "es-419", "iw") to the closest language we write, or null.
 * Chinese splits by script: Taiwan, Hong Kong and Macau read Traditional, everywhere else Simplified.
 */
export function matchLocale(tag: string): Locale | null {
  const parts = tag.trim().toLowerCase().replace(/_/g, "-").split("-");
  const lang = parts[0];
  if (!lang) return null;
  if (lang === "zh") {
    if (parts.includes("hant") || parts.some((p) => p === "tw" || p === "hk" || p === "mo")) return "zh-Hant";
    return "zh-Hans";
  }
  if (lang === "iw") return "he";
  return LOCALES.find((l) => l === lang) ?? null;
}

/** The visitor's preferred language we support, from an Accept-Language header, honouring q-values. */
export function fromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag, q: q ? Number(q.slice(2)) : 1, index };
    })
    .filter((r) => r.tag && r.tag !== "*" && r.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranked) {
    const locale = matchLocale(tag);
    if (locale) return locale;
  }
  return null;
}

/** First match from a browser's navigator.languages. */
export function fromLanguages(tags: readonly string[]): Locale | null {
  for (const tag of tags) {
    const locale = matchLocale(tag);
    if (locale) return locale;
  }
  return null;
}

/** Plural category for a count, in that language's own rules (Arabic has six, Japanese one). */
export function pluralCategory(locale: Locale, n: number): Intl.LDMLPluralRule {
  return new Intl.PluralRules(locale).select(n);
}

/** Picks the form for a count. `other` is required; a language uses whichever other categories it has. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export const plural =
  (locale: Locale) =>
  (n: number, forms: PluralForms): string =>
    forms[pluralCategory(locale, n)] ?? forms.other;

/** The tag to format dates and numbers with. sendm8 writes British English: 8 Dec 2026, 09:14. */
export const intlTag = (locale: Locale): string => (locale === "en" ? "en-GB" : locale);
