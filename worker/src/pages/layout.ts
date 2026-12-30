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
 * site's visitors see. Styled like the site and the dashboard: black on white (the reverse at night),
 * 1px rules, one tomato button. They stay quiet and fast, with no web fonts or scripts of their own.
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
    --bg: #fff; --card: #fff; --pale: #f5f6f7; --ink: #101114; --muted: #5a5f68; --line: #dfe1e5; --edge: #868b94;
    --signal: #ff5533; --signal-hover: #ff7a5c; --signal-press: #e8492a; --on-signal: #101114; --signal-text: #bf3414; }
  @media (prefers-color-scheme: dark) { :root {
    --bg: #101114; --card: #191b1f; --pale: #1f2126; --ink: #fff; --muted: #a4a9b2; --line: #33363d; --edge: #7d828c;
    --signal-text: #ff8a70; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: 24px 16px;
         background: var(--bg); color: var(--ink);
         font: 16px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif; }
  main { width: 100%; max-width: 32rem; }
  .logo { display: inline-block; margin: 0 0 16px; color: var(--ink); text-decoration: none; font-weight: 800; font-size: 21px; letter-spacing: -0.03em; line-height: 1; }
  .logo b { display: inline-block; width: 18px; height: 18px; overflow: hidden; margin-inline-start: 2px; border-radius: 3px;
            background: var(--signal); color: #fff; font-size: 14px; line-height: 18px; letter-spacing: 0; text-align: center; vertical-align: baseline; }
  .card { padding: 28px; background: var(--card); border: 1px solid var(--line); border-radius: 8px; }
  h1 { margin: 0 0 12px; font-size: 26px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; overflow-wrap: break-word; }
  :lang(ar) h1 { letter-spacing: normal; }
  p { margin: 0 0 14px; overflow-wrap: break-word; }
  .card > :last-child { margin-bottom: 0; }
  .muted { color: var(--muted); font-size: 14px; }
  .alert { color: var(--signal-text); font-weight: 600; }
  a { color: inherit; text-decoration-thickness: 1px; text-underline-offset: 0.18em; }
  a:hover { text-decoration-thickness: 2px; }
  :focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  .tag { display: inline-block; margin: 0 0 12px; padding: 2px 7px; border-radius: 4px; background: var(--pale); color: var(--muted); font-size: 13px; font-weight: 600; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
  .actions + p { margin-top: 14px; }
  .btn { display: inline-flex; align-items: center; justify-content: center; max-width: 100%; min-height: 44px; padding: 8px 18px; border: 1px solid var(--edge); border-radius: 6px; background: transparent; color: var(--ink);
         font: inherit; font-weight: 600; line-height: 1.2; text-align: center; text-decoration: none; overflow-wrap: anywhere; cursor: pointer; }
  .btn:active { background: var(--line); }
  .btn-primary { background: var(--signal); border-color: var(--signal); color: var(--on-signal); }
  /* The confirmed page's optional question: below the main action, quieter than it. */
  .ask { margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--line); }
  /* On the page after an answer the extra comes straight under the thanks, and its two forms read as one. */
  .ask-first { margin-top: 4px; padding-top: 0; border-top: 0; }
  .ask-first + .ask { margin-top: 0; padding-top: 0; border-top: 0; }
  .ask fieldset { margin: 0 0 14px; padding: 0; border: 0; min-width: 0; }
  .ask legend, .ask label { display: block; margin-bottom: 10px; padding: 0; font-size: 15px; font-weight: 600; }
  .ask legend .muted, .ask label .muted { font-weight: 400; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 40px; padding: 8px 12px; border: 1px solid var(--edge); border-radius: 6px; background: transparent; color: var(--ink);
          font: inherit; font-size: 14px; font-weight: 500; line-height: 1.3; text-align: start; cursor: pointer; }
  .chip:active { background: var(--line); }
  /* Touch screens keep :hover after a tap, which would leave the button lit. */
  @media (hover: hover) {
    .btn:hover, .chip:hover { background: var(--pale); border-color: var(--ink); }
    .btn-primary:hover { background: var(--signal-hover); border-color: var(--signal-hover); }
  }
  .btn-primary:active { background: var(--signal-press); border-color: var(--signal-press); }
  .ask-row { display: flex; gap: 8px; }
  .input { flex: 1; min-width: 0; min-height: 44px; padding: 8px 12px; border: 1px solid var(--edge); border-radius: 6px; background: var(--card); color: var(--ink); font: inherit; }
  .input:focus-visible { outline-offset: 0; }
  .last { margin: 20px 0 0; }
  footer { margin: 16px 0 0; font-size: 13px; color: var(--muted); }
  .langs { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 16px 0 0; font-size: 13px; color: var(--muted); }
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

/** A form button, tomato for the one primary action on the page. */
export function pageButton(label: string, attrs: string, primary = false): string {
  return `<button type="submit" class="btn${primary ? " btn-primary" : ""}" ${attrs}>${escapeHtml(label)}</button>`;
}

/** A link styled as a button. */
export function pageLink(label: string, href: string, primary = false): string {
  return `<a class="btn${primary ? " btn-primary" : ""}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}
