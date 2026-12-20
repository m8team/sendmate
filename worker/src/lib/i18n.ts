import { fromAcceptLanguage, isLocale, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { escapeHtml } from "./http";

/**
 * Puts values into a translated sentence for HTML. The sentence is escaped as a whole; the values named in
 * `markup` (an address in bold, an endpoint in code) go in as formatted HTML, wherever the language puts them.
 */
export function rich<V extends Record<string, unknown>>(message: (v: V) => string, values: V, markup: { [K in keyof V]?: string } = {}): string {
  const tokens: Record<string, unknown> = { ...values };
  for (const key of Object.keys(markup)) tokens[key] = `\u0001${key}\u0002`;
  let out = escapeHtml(message(tokens as V));
  for (const [key, html] of Object.entries(markup)) out = out.split(`\u0001${key}\u0002`).join(html as string);
  return out;
}

export const strong = (text: string) => `<strong>${escapeHtml(text)}</strong>`;

/**
 * The language a browser asks for. Only browsers send Accept-Language, so scripts, curl and coding
 * agents get English, the language error messages are written for developers in.
 */
export const requestLocale = (req: Request): Locale | null => fromAcceptLanguage(req.headers.get("accept-language"));

/** A `lang` the page was asked for, in the query string or a form field. */
export const askedLocale = (value: unknown): Locale | null => (isLocale(value) ? value : null);

type VisitorMessages = Record<string, string | ((v: Record<string, string | number>) => string)>;

/**
 * A submission error in the visitor's language: these reach people through a site's own form (fetch
 * handlers show `error.message` as it is). Codes without a translation keep their English message. With
 * `list`, a sign-up to a list (`/l/`): its wording from `visitorList` where it has one, else `visitor`.
 */
export function visitorMessage(locale: Locale, code: string, params: Record<string, string | number>, english: string, opts: { list?: boolean } = {}): string {
  if (locale === "en") return english;
  const all = messagesFor(locale);
  const message = (opts.list ? (all.visitorList as unknown as VisitorMessages)[code] : undefined) ?? (all.visitor as unknown as VisitorMessages)[code];
  if (message === undefined) return english;
  return typeof message === "function" ? message(params) : message;
}
