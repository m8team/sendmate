import { DEFAULT_LOCALE, LOCALES, messagesFor, textDirection, type Locale } from "@sendm8/shared/i18n";
import { escapeHtml } from "../lib/http";

interface PageOptions {
  title: string;
  heading: string;
  /** Already-escaped HTML. */
  body: string;
  status?: number;
  /** Extra trusted markup for <head>, e.g. third-party scripts. */
  head?: string;
  /** The page's language. Pages without one are English. */
  locale?: Locale;
  /** Offer every language, linking each to this page in it (the confirm pages, read by owners). */
  switcher?: (locale: Locale) => string;
}

/**
 * Server-rendered pages: the confirm pages owners see, and the captcha check, error and expiry pages a
 * site's visitors see. Styled like the dashboard and the emails: the same paper and ink, plain type,
 * 1px rules, one red button. They stay quiet and fast, with no web fonts or scripts of their own.
 */
export function renderPage({ title, heading, body, status = 200, head = "", locale = DEFAULT_LOCALE, switcher }: PageOptions): Response {
  const t = messagesFor(locale).page;
  const languages = switcher
    ? `<nav class="langs" aria-label="${escapeHtml(t.language)}">${LOCALES.map((l) =>
        l === locale
          ? `<span aria-current="true" lang="${l}">${escapeHtml(messagesFor(l).languageName)}</span>`
          : `<a href="${escapeHtml(switcher(l))}" lang="${l}" hreflang="${l}">${escapeHtml(messagesFor(l).languageName)}</a>`,
      ).join("")}</nav>`
    : "";
  const html = `<!doctype html>
<html lang="${locale}" dir="${textDirection(locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light dark;
    --bg: #f2ede2; --card: #faf7f0; --sunk: #e8e1d3; --ink: #16140f; --muted: #5c564b; --line: #d6d2ca;
    --signal: #cc3117; --on-signal: #fff8ee; --signal-text: #b32a10; --mark: #e23b1e; }
  @media (prefers-color-scheme: dark) { :root {
    --bg: #16140f; --card: #1b1914; --sunk: #0d0c09; --ink: #f2ede2; --muted: #a39b8c; --line: #3b362d;
    --signal: #ff5a38; --on-signal: #16140f; --signal-text: #ff8a6e; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px 16px;
         background: var(--bg); color: var(--ink);
         font: 16px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif; }
  main { width: 100%; max-width: 32rem; }
  .logo { display: inline-block; margin: 0 0 16px 4px; color: var(--ink); text-decoration: none; font-weight: 800; font-size: 19px; letter-spacing: -0.02em; line-height: 1; }
  .logo b { display: inline-block; width: 16px; height: 16px; overflow: hidden; margin-inline-start: 1px; border-radius: 3px;
            background: var(--mark); color: #fff8ee; font-size: 12px; line-height: 16px; text-align: center; vertical-align: baseline; }
  [dir="rtl"] .logo { margin: 0 4px 16px 0; }
  .card { padding: 28px; background: var(--card); border: 1px solid var(--line); border-radius: 4px; }
  h1 { margin: 0 0 12px; font-size: 22px; line-height: 1.3; font-weight: 700; letter-spacing: -0.01em; }
  :lang(ar) h1 { letter-spacing: normal; }
  p { margin: 0 0 14px; }
  .muted { color: var(--muted); font-size: 14px; }
  .alert { color: var(--signal-text); font-weight: 600; }
  a { color: inherit; }
  .tag { display: inline-block; margin: 0 0 12px; padding: 2px 7px; border-radius: 4px; background: var(--sunk); color: var(--muted); font-size: 12px; font-weight: 600; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
  .actions + p { margin-top: 14px; }
  .btn { display: inline-block; padding: 11px 18px; border: 1px solid var(--line); border-radius: 4px; background: transparent; color: var(--ink);
         font: 600 15px/1 inherit; font-family: inherit; text-decoration: none; cursor: pointer; }
  .btn-primary { background: var(--signal); border-color: var(--signal); color: var(--on-signal); }
  .btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  /* The confirmed page's go-live step: text to copy, which one click selects. */
  .live { margin: 20px 0; padding: 18px 0 4px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  h2 { margin: 0 0 8px; font-size: 17px; line-height: 1.35; font-weight: 700; }
  pre { margin: 0 0 14px; padding: 12px; max-height: 15rem; overflow: auto; background: var(--sunk); border-radius: 4px;
        font: 12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere;
        -webkit-user-select: all; user-select: all; }
  pre:focus-visible, summary:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  summary { margin: 0 0 12px; font-size: 14px; font-weight: 600; cursor: pointer; }
  /* The confirmed page's optional question: below the main action, quieter than it. */
  .ask { margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--line); }
  /* On the page after an answer the extra comes straight under the thanks, and its two forms read as one. */
  .ask-first { margin-top: 4px; padding-top: 0; border-top: 0; }
  .ask-first + .ask { margin-top: 0; padding-top: 0; border-top: 0; }
  .ask fieldset { margin: 0 0 14px; padding: 0; border: 0; min-width: 0; }
  .ask legend, .ask label { display: block; margin-bottom: 10px; padding: 0; font-size: 15px; font-weight: 600; }
  .ask legend .muted, .ask label .muted { font-weight: 400; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 40px; padding: 8px 12px; border: 1px solid var(--line); border-radius: 4px; background: transparent; color: var(--ink);
          font: 500 14px/1.3 inherit; font-family: inherit; text-align: start; cursor: pointer; }
  .chip:hover { background: var(--sunk); }
  .chip:focus-visible, .input:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  .ask-row { display: flex; gap: 8px; }
  .input { flex: 1; min-width: 0; padding: 10px 12px; border: 1px solid var(--line); border-radius: 4px; background: var(--bg); color: var(--ink); font: inherit; font-size: 15px; }
  .ask .btn { padding: 10px 14px; }
  footer { margin: 16px 4px 0; font-size: 12px; color: var(--muted); }
  .langs { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 16px 4px 0; font-size: 13px; color: var(--muted); }
  .langs span { color: var(--ink); font-weight: 600; }
</style>
${head}
</head>
<body>
<main>
<a class="logo" href="https://sendm8.com" dir="ltr">sendm<b>8</b></a>
<div class="card">
<h1>${escapeHtml(heading)}</h1>
${body}
</div>
<footer>${escapeHtml(t.poweredBy({ sendm8: "\u0001" })).replace("\u0001", '<a href="https://sendm8.com">sendm8</a>')}</footer>
${languages}
</main>
</body>
</html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-language": locale },
  });
}

/** A quiet status label above the heading, on the pages that stay in English. */
export function stamp(label: string): string {
  return `<span class="tag">${escapeHtml(label)}</span>`;
}

/** A form button, red for the one primary action on the page. */
export function pageButton(label: string, attrs: string, primary = false): string {
  return `<button type="submit" class="btn${primary ? " btn-primary" : ""}" ${attrs}>${escapeHtml(label)}</button>`;
}

/** A link styled as a button. */
export function pageLink(label: string, href: string, primary = false): string {
  return `<a class="btn${primary ? " btn-primary" : ""}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}
