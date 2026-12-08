import { fromAcceptLanguage, type Locale } from "./locales";

/**
 * Which language to write to a form's owner in, decided once when the form first gets a submission.
 * Most owners never sign in, so there's no setting to read: we go on what the form sends and where.
 *
 * Strongest first:
 *  1. The writing system of the submitted text. A form whose messages are in Chinese, Arabic or Cyrillic
 *     belongs to someone who reads them. Agents setting a form up send their test in the owner's language.
 *  2. Words only one Latin-script language uses (ñ, "obrigado", "merci"…), needing two hits, since names
 *     and addresses throw up stray matches.
 *  3. The submitting browser's Accept-Language, when it's a browser (curl and scripts send none).
 *  4. The owner's mail provider (qq.com, mail.ru, naver.com) or country domain (.tw, .jp).
 *  5. The site's country domain.
 * Otherwise English. A wrong guess costs little: every translated email ends with a line in English.
 */
export interface LocaleHints {
  /** Field values (and names) from the first submission or two. */
  texts?: string[];
  ownerEmail?: string | null;
  referrer?: string | null;
  acceptLanguage?: string | null;
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

const HAN = /[㐀-鿿]/g;
const KANA = /[぀-ヿ]/g;
const HANGUL = /[가-힯ᄀ-ᇿ]/g;
const ARABIC = /[؀-ۿݐ-ݿ]/g;
const HEBREW = /[֐-׿]/g;
const CYRILLIC = /[Ѐ-ӿ]/g;

/** Common characters that differ between the scripts: 们/們, 这/這, 请/請, 电/電, 联/聯… */
const SIMPLIFIED = /[们这个来时会说对还为与学问电开关门专业联络请谢预约资讯点产买卖车东发见务报价单书长样经过动线]/g;
const TRADITIONAL = /[們這個來時會說對還為與學問電開關門專業聯絡請謝預約資訊點產買賣車東發見務報價單書長樣經過動線]/g;

/** Whole words, with Unicode-aware edges: \b only knows ASCII, so it misses "você" and "téléphone". */
const words = (list: string[]) => `(?<!\\p{L})(?:${list.join("|")})(?!\\p{L})`;

/** Letters and words only one language in Latin script uses. Each pattern counts hits. */
const LATIN: [Locale, RegExp][] = [
  ["es", new RegExp(`ñ|¿|¡|${words(["hola", "gracias", "mensaje", "nombre", "teléfono", "correo", "quiero", "necesito", "información", "cotización", "buenos días", "empresa"])}`, "giu")],
  ["pt", new RegExp(`[ãõ]|ç[ãa]o|${words(["olá", "obrigad[oa]", "você", "não", "mensagem", "nome", "telefone", "gostaria", "orçamento", "bom dia"])}`, "giu")],
  ["fr", new RegExp(`${words(["bonjour", "merci", "vous", "votre", "je suis", "prénom", "téléphone", "devis", "société", "être", "très"])}`, "giu")],
  ["de", new RegExp(`ß|${words(["hallo", "danke", "nachricht", "für", "ich", "möchte", "bitte", "vielen dank", "guten tag", "anfrage", "firma"])}`, "giu")],
  ["it", new RegExp(`${words(["ciao", "grazie", "messaggio", "nome e cognome", "vorrei", "buongiorno", "preventivo", "azienda", "richiesta", "perché"])}`, "giu")],
  ["tr", new RegExp(`[ğşı]|İ|${words(["merhaba", "teşekkür(?:ler)?", "mesaj", "adınız", "telefon numarası", "istiyorum", "lütfen"])}`, "giu")],
];

function fromText(texts: string[]): Locale | null {
  const text = texts.join(" \n ").slice(0, 4000);
  if (count(text, KANA) >= 2) return "ja";
  if (count(text, HANGUL) >= 2) return "ko";
  if (count(text, HAN) >= 2) return count(text, TRADITIONAL) > count(text, SIMPLIFIED) ? "zh-Hant" : "zh-Hans";
  if (count(text, ARABIC) >= 3) return "ar";
  if (count(text, HEBREW) >= 3) return "he";
  if (count(text, CYRILLIC) >= 3) return "ru";
  let best: [Locale, number] | null = null;
  for (const [locale, pattern] of LATIN) {
    const hits = count(text, pattern);
    if (hits >= 2 && (!best || hits > best[1])) best = [locale, hits];
  }
  return best?.[0] ?? null;
}

/** Mail providers whose users mostly read one language. */
const PROVIDERS: Record<string, Locale> = {
  "qq.com": "zh-Hans",
  "foxmail.com": "zh-Hans",
  "163.com": "zh-Hans",
  "126.com": "zh-Hans",
  "yeah.net": "zh-Hans",
  "sina.com": "zh-Hans",
  "sina.cn": "zh-Hans",
  "sohu.com": "zh-Hans",
  "aliyun.com": "zh-Hans",
  "139.com": "zh-Hans",
  "mail.ru": "ru",
  "bk.ru": "ru",
  "list.ru": "ru",
  "inbox.ru": "ru",
  "yandex.ru": "ru",
  "yandex.com": "ru",
  "rambler.ru": "ru",
  "naver.com": "ko",
  "daum.net": "ko",
  "hanmail.net": "ko",
  "kakao.com": "ko",
  "yahoo.co.jp": "ja",
  "docomo.ne.jp": "ja",
  "uol.com.br": "pt",
  "bol.com.br": "pt",
  "terra.com.br": "pt",
  "gmx.de": "de",
  "web.de": "de",
  "t-online.de": "de",
  "libero.it": "it",
  "virgilio.it": "it",
  "orange.fr": "fr",
  "laposte.net": "fr",
  "free.fr": "fr",
  "wanadoo.fr": "fr",
};

/**
 * Country domains that point to one language. Generic-use ones (.co, .io, .ai, .me, .tv) and
 * multilingual countries (.ch, .be, .ca) are left out on purpose.
 */
const COUNTRY_DOMAINS: Record<string, Locale> = {
  cn: "zh-Hans",
  tw: "zh-Hant",
  hk: "zh-Hant",
  mo: "zh-Hant",
  jp: "ja",
  kr: "ko",
  ru: "ru",
  by: "ru",
  kz: "ru",
  br: "pt",
  pt: "pt",
  es: "es",
  mx: "es",
  ar: "es",
  cl: "es",
  pe: "es",
  uy: "es",
  ve: "es",
  ec: "es",
  bo: "es",
  py: "es",
  fr: "fr",
  de: "de",
  at: "de",
  it: "it",
  tr: "tr",
  il: "he",
  sa: "ar",
  ae: "ar",
  eg: "ar",
  jo: "ar",
  ma: "ar",
  dz: "ar",
  iq: "ar",
  kw: "ar",
  qa: "ar",
  om: "ar",
  bh: "ar",
  lb: "ar",
  tn: "ar",
};

function fromHost(host: string | null | undefined): Locale | null {
  if (!host) return null;
  const name = host.toLowerCase().replace(/\.$/, "");
  for (const [provider, locale] of Object.entries(PROVIDERS)) {
    if (name === provider || name.endsWith(`.${provider}`)) return locale;
  }
  const tld = name.split(".").pop() ?? "";
  return COUNTRY_DOMAINS[tld] ?? null;
}

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function detectLocale(hints: LocaleHints): Locale | null {
  return (
    fromText(hints.texts ?? []) ??
    fromAcceptLanguage(hints.acceptLanguage) ??
    fromHost(hints.ownerEmail?.split("@").pop()) ??
    fromHost(hostOf(hints.referrer))
  );
}
