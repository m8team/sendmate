/**
 * Docs for AI assistants, built from the rendered /docs page so the two can never drift apart.
 * The build (src/integrations/llms-docs.ts) turns dist/docs/index.html into:
 *   /llms.txt        an index in the llmstxt.org format
 *   /llms-full.txt   every section in one Markdown file
 *   /docs/<id>.md    one Markdown file per section
 */
import { parse } from 'parse5';
import type { DefaultTreeAdapterMap } from 'parse5';
import { limits } from '../config/site';

type Node = DefaultTreeAdapterMap['childNode'] | DefaultTreeAdapterMap['document'];
type Element = DefaultTreeAdapterMap['element'];

export interface DocsSectionMarkdown {
  id: string;
  title: string;
  markdown: string;
}

/** A group of docs sections (forms, lists), for the llms.txt index. */
export interface DocsGroupInfo {
  id: string;
  title: string;
  path: string;
  summary: string;
}

export interface SiteInfo {
  name: string;
  url: string;
  description: string;
  endpointBase: string;
  repo: string;
}

// ── Tree helpers ────────────────────────────────────────────────────────────

const isElement = (node: Node): node is Element => 'tagName' in node;
const attr = (el: Element, name: string) => el.attrs.find((a) => a.name === name)?.value;
const classes = (el: Element) => (attr(el, 'class') ?? '').split(/\s+/).filter(Boolean);
const hasClass = (el: Element, name: string) => classes(el).includes(name);
const children = (node: Node): Node[] => ('childNodes' in node ? node.childNodes : []);
const elements = (node: Node) => children(node).filter(isElement);

function textOf(node: Node): string {
  if (node.nodeName === '#text') return (node as DefaultTreeAdapterMap['textNode']).value;
  return children(node).map(textOf).join('');
}

function find(node: Node, test: (el: Element) => boolean): Element | undefined {
  for (const child of elements(node)) {
    if (test(child)) return child;
    const found = find(child, test);
    if (found) return found;
  }
  return undefined;
}

function findAll(node: Node, test: (el: Element) => boolean, out: Element[] = []): Element[] {
  for (const child of elements(node)) {
    if (test(child)) out.push(child);
    else findAll(child, test, out);
  }
  return out;
}

/** UI chrome with nothing to read: icons, copy buttons, tab strips, heading anchors, avatars. */
function isChrome(el: Element): boolean {
  if (['svg', 'button', 'script', 'style', 'template', 'caption'].includes(el.tagName)) return true;
  if (attr(el, 'aria-hidden') === 'true') return true;
  return ['dh-anchor', 'notice-icon', 'cb-tablist', 'copy-btn', 'ds-h3-no', 'j-no', 'dc-meta', 'dc-avatar'].some((c) => hasClass(el, c));
}

// ── Inline ──────────────────────────────────────────────────────────────────

const BLOCK_TAGS = new Set(['p', 'ul', 'ol', 'dl', 'table', 'pre', 'figure', 'aside', 'div', 'section', 'header', 'footer', 'h2', 'h3', 'h4', 'blockquote']);

function codeSpan(text: string): string {
  const fence = text.includes('`') ? '``' : '`';
  return `${fence}${text}${fence}`;
}

function inline(node: Node, base: string): string {
  if (node.nodeName === '#text') return (node as DefaultTreeAdapterMap['textNode']).value.replace(/\s+/g, ' ');
  if (!isElement(node)) return '';
  if (isChrome(node)) return '';
  const inner = () => children(node).map((c) => inline(c, base)).join('');
  switch (node.tagName) {
    case 'code':
      return codeSpan(textOf(node));
    case 'strong':
    case 'b': {
      const text = inner().trim();
      return text ? `**${text}**` : '';
    }
    case 'em':
    case 'i': {
      const text = inner().trim();
      return text ? `_${text}_` : '';
    }
    case 'br':
      return '\n';
    case 'a': {
      const text = inner().trim();
      const href = attr(node, 'href');
      return href && text ? `[${text}](${absolute(href, base)})` : text;
    }
    default:
      return inner();
  }
}

/** Links work anywhere the Markdown ends up: in-page anchors and site paths become full URLs. */
function absolute(href: string, base: string): string {
  if (/^[a-z]+:/i.test(href)) return href;
  return new URL(href, base).toString();
}

const tidy = (text: string) => text.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/ {2,}/g, ' ').trim();

// ── Blocks ──────────────────────────────────────────────────────────────────

function codeFence(pre: Element, label?: string): string {
  const lang = attr(pre, 'data-language') ?? '';
  const code = textOf(pre).replace(/^\n+|\s+$/g, '');
  const fence = code.includes('```') ? '````' : '```';
  const heading = label ? `${label}\n\n` : '';
  return `${heading}${fence}${lang === 'plaintext' || lang === 'text' ? '' : lang}\n${code}\n${fence}`;
}

const quote = (content: string) => content.split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n');

/** A list. Nesting comes from the parent item, which indents everything after its first line. */
function list(el: Element, base: string): string {
  const ordered = el.tagName === 'ol';
  return elements(el)
    .filter((li) => li.tagName === 'li')
    .map((li, i) => {
      const marker = ordered ? `${i + 1}.` : '-';
      let content = '';
      let text = '';
      const add = (part: string, separator: string) => {
        if (part) content += (content ? separator : '') + part;
      };
      const flushText = () => {
        add(tidy(text), '\n\n');
        text = '';
      };
      for (const child of children(li)) {
        if (isElement(child) && (child.tagName === 'ul' || child.tagName === 'ol')) {
          flushText();
          add(list(child, base), '\n');
        } else if (isElement(child) && BLOCK_TAGS.has(child.tagName)) {
          flushText();
          add(blocks(child, base, true).join('\n\n'), '\n\n');
        } else {
          text += inline(child, base);
        }
      }
      flushText();
      const [first = '', ...rest] = content.split('\n');
      return [`${marker} ${first}`, ...rest.map((line) => (line ? `   ${line}` : ''))].join('\n');
    })
    .join('\n');
}

function table(el: Element, base: string): string {
  const rows = findAll(el, (n) => n.tagName === 'tr').map((tr) =>
    elements(tr)
      .filter((cell) => cell.tagName === 'td' || cell.tagName === 'th')
      .map((cell) => tidy(children(cell).map((c) => inline(c, base)).join('')).replace(/\|/g, '\\|').replace(/\n/g, ' ') || ' '),
  );
  if (!rows.length) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? ' ').join(' | ')} |`;
  const [head, ...body] = rows;
  return [line(head!), line(Array(width).fill('---')), ...body.map(line)].join('\n');
}

/** `inList`: inside a list item, where a Markdown heading would break the list, so headings become bold text. */
function blocks(node: Node, base: string, inList = false): string[] {
  const out: string[] = [];
  let pending = '';
  const flush = () => {
    if (pending.trim()) out.push(tidy(pending));
    pending = '';
  };

  for (const child of children(node)) {
    if (!isElement(child)) {
      pending += inline(child, base);
      continue;
    }
    if (isChrome(child)) continue;
    const el = child;
    const tag = el.tagName;

    if (!BLOCK_TAGS.has(tag) && !['li', 'dt', 'dd'].includes(tag)) {
      pending += inline(el, base);
      continue;
    }
    flush();

    if (tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const text = tidy(inline(el, base));
      out.push(inList ? `**${text}**` : `${'#'.repeat(Number(tag[1]))} ${text}`);
    } else if (tag === 'p') {
      const text = tidy(children(el).map((c) => inline(c, base)).join(''));
      if (text) out.push(text);
    } else if (tag === 'ul' || tag === 'ol') out.push(list(el, base));
    else if (tag === 'dl') {
      const items: string[] = [];
      for (const item of elements(el)) {
        const pair = item.tagName === 'div' ? elements(item) : [item];
        for (const part of pair) {
          const text = tidy(inline(part, base));
          if (!text) continue;
          if (part.tagName === 'dt') items.push(`- **${text}**`);
          else if (part.tagName === 'dd') items[items.length - 1] = `${items.at(-1) ?? '-'}: ${text}`;
        }
      }
      out.push(items.join('\n'));
    } else if (tag === 'table') out.push(table(el, base));
    else if (tag === 'pre') out.push(codeFence(el));
    else if (tag === 'aside' && hasClass(el, 'notice')) {
      const title = find(el, (n) => hasClass(n, 'notice-title'));
      const body = find(el, (n) => hasClass(n, 'notice-body'));
      const content = [title ? `**${tidy(inline(title, base))}**` : '', ...(body ? blocks(body, base) : [])].filter(Boolean).join('\n\n');
      out.push(quote(content));
    } else if (hasClass(el, 'dc')) {
      // The Discord mock-up: its label, then the message itself as a quote.
      const embed = find(el, (n) => hasClass(n, 'dc-embed'));
      out.push(`_${attr(el, 'aria-label') ?? 'Example message'}:_`, quote(embed ? blocks(embed, base).join('\n\n') : ''));
    } else if (hasClass(el, 'codetabs')) {
      const labels = findAll(el, (n) => hasClass(n, 'cb-tab')).map((b) => tidy(textOf(b)));
      findAll(el, (n) => hasClass(n, 'cb-panel')).forEach((panel, i) => {
        const file = find(panel, (n) => hasClass(n, 'cb-file'));
        const pre = find(panel, (n) => n.tagName === 'pre');
        const fileName = file ? tidy(textOf(file)) : '';
        const name = [labels[i], fileName && fileName !== labels[i] && `\`${fileName}\``].filter(Boolean).join(': ');
        if (pre) out.push(codeFence(pre, name ? `**${name}**` : undefined));
      });
    } else if (hasClass(el, 'codeblock')) {
      const file = find(el, (n) => hasClass(n, 'cb-name'));
      const pre = find(el, (n) => n.tagName === 'pre');
      if (pre) out.push(codeFence(pre, file ? `\`${tidy(textOf(file))}\`` : undefined));
    } else if (tag === 'a') {
      pending += inline(el, base);
    } else {
      out.push(...blocks(el, base, inList));
    }
  }
  flush();
  return out.filter(Boolean);
}

// ── Documents ───────────────────────────────────────────────────────────────

/** Splits the rendered docs page into one Markdown document per section. */
export function docsToMarkdown(html: string, pageUrl: string): DocsSectionMarkdown[] {
  const doc = parse(html);
  return findAll(doc, (el) => el.tagName === 'section' && hasClass(el, 'ds') && Boolean(attr(el, 'id'))).map((section) => {
    const id = attr(section, 'id')!;
    const heading = find(section, (el) => el.tagName === 'h2');
    const title = heading ? tidy(inline(heading, pageUrl)) : id;
    const body = elements(section).filter((el) => el.tagName !== 'header');
    const markdown = body.flatMap((el) => blocks({ nodeName: 'div', tagName: 'div', attrs: [], childNodes: [el] } as unknown as Element, pageUrl)).join('\n\n');
    return { id, title, markdown };
  });
}

const sectionUrl = (site: SiteInfo, id: string) => `${site.url}/docs/${id}.md`;

function preamble(site: SiteInfo): string {
  return `# ${site.name}

> ${site.description}

sendm8 does two different things. Pick the one the user asked for:

- **Forms** (\`/f/\`): a contact, enquiry, quote or booking form. sendm8 delivers each submission to the site's owner by email, Discord, Slack, Telegram or webhook. Setup for a coding agent: ${site.url}/setup.md
- **Sign-up lists** (\`/l/\`): a waitlist, early-access list or newsletter sign-up. sendm8 keeps each email address and never emails anyone on the list; the owner exports it. Setup for a coding agent: ${site.url}/setup-waitlist.md

Don't point a waitlist at a form, or a contact form at a list.

Quickstart: a working contact form, with no account and no API key. Replace \`you@example.com\` with the address that should receive submissions. The first submission emails that address a one-time confirmation link; later ones are delivered straight away. If you're an AI agent adding this form, send one test submission as JSON with \`"_test": 1\` (it sets the form up and emails the owner the confirmation link, but isn't stored or delivered), then tell the user to open the "Confirm form submissions" email from sendm8 (check spam), click "Confirm and deliver", then "Yes, deliver them": nothing is delivered until they do. To see whether they have, \`GET\` the \`status_url\` from the test submission's response.

\`\`\`html
<form action="${site.endpointBase}you@example.com" method="POST">
  <input type="email" name="email" placeholder="Your email" required>
  <textarea name="message" placeholder="Your message" required></textarea>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="llms">
  <button type="submit">Send</button>
</form>
\`\`\`

Key facts:

- Endpoint: \`POST ${site.endpointBase}{formId}\`, or \`POST ${site.endpointBase}{email}\` with no account (the owner confirms once by email).
- Send \`Accept: application/json\` to get JSON back. A request whose \`Accept\` doesn't include \`text/html\` (curl, server code) gets JSON even without it; only a browser's own form post gets a redirect. Success: \`{ "ok": true, "id": "…" }\`. Failure: \`{ "ok": false, "error": { "code": "…", "message": "…" } }\` with a 4xx or 5xx status.
- Test submissions: add \`_test=1\` to the body (or send the header \`X-Sendm8-Test: 1\`). Nothing is stored, delivered or counted against the form's limits, and the answer is always JSON: \`outcome\` is what a real submission like it would get (\`delivered\`, \`waiting\` for the owner to confirm, \`held\`, \`spam\` or \`refused\`), with a \`message\`, the spam checks' \`spam.verdict\` and \`spam.reasons\`, the \`special_fields\` sendm8 acted on and the \`ignored_fields\` it didn't, the \`reply_to\` address, \`origin\` (\`host\`, \`allowed\`), \`captcha\` and field \`errors\`. On a new \`/f/{email}\` endpoint it still opens the endpoint and emails the owner the confirmation link, and the answer has \`status_url\`. Rate limits, the caps on new endpoints and blocks apply to tests as to real submissions.
- On a \`/f/{email}\` endpoint the owner hasn't confirmed yet, success also has \`"pending": "confirmation"\` and a \`message\` saying when the confirmation link was emailed (address masked): the submission is stored but not delivered until it's clicked. It also has a \`status_url\`: a \`GET\` on it returns \`{ "status": "pending", "confirmation_sent_at": "…", "can_resend_at": "…", "confirmation_bounced": false }\`, and \`status\` turns to \`"active"\` once the owner confirms (or \`"declined"\` if they chose "Not me"). Check it instead of posting again to find out. If \`confirmation_bounced\` is \`true\` (the \`message\` says so too), the address can't receive mail: ask the user for the right one. It works for that form only, for 7 days. One link is sent per 24 hours, plus one reminder after a day if messages from a real website are waiting, and at most ${limits.confirmationsPerInboxPerDay} a day to one inbox however its address is written (\`+tags\`, and dots or googlemail.com for Gmail all count as the same inbox).
- One inbox can have ${limits.unconfirmedFormsPerInbox} no-account forms waiting for confirmation (ones made over 30 days ago don't count). A new \`/f/{email}\` endpoint for it after that gets \`429 unconfirmed_forms_waiting\`: the owner should confirm the forms already waiting (the links are in the emails already sent, check spam) or sign in. Don't work around it with another \`+tag\`. If the owner clicked "No, this wasn't me" for any spelling of the address, new endpoints for it get \`410 inbox_declined\` (sign in with the address to undo it).
- New no-account endpoints are also capped per IP per day (\`429 too_many_new_forms\`) and across all of sendm8 per hour (\`429 new_forms_paused\`: try again next hour, or sign in).${limits.newFormsPerDomainPerHour > 0 ? ` Only ${limits.newFormsPerDomainPerHour} addresses at one company's domain can get a new endpoint within an hour (mail providers like gmail.com don't count); the next gets \`429 domain_forms_paused\`: try again in an hour, or sign in and create the forms there.` : ""}${limits.bouncesPerDomainPerDay > 0 ? ` Once sendm8's emails to one domain hard-bounce ${limits.bouncesPerDomainPerDay} times in a UTC day, new endpoints for addresses there get \`429 domain_bouncing\` until midnight UTC (never for big providers like gmail.com): check the address is real.` : ""} Submissions through Tor are refused (\`403 tor_not_allowed\`).
- Email endpoints refuse posts that claim to come from sendm8.com itself (\`400 invalid_origin\`), and forms without an account have a lower monthly submission cap than signed-in ones (lifted when the owner signs in with the same address); the owner is emailed as they near it.
- Special fields match Formspree: \`_replyto\` (or \`reply_to\`, \`replyTo\`, \`email\`), \`_subject\`, \`_next\`, \`_gotcha\`, \`_cc\`. There's no \`to\`: submissions always go to the form's owner. Also \`_site\`: the site's domain (\`yourstudio.com\`), for a test you send from a script. A script sends no page address, so without it the confirmation email can't say which site the form is for. It's shown as what you said, not checked, and only a plain public hostname counts.
- To send yourself a notification from your own server or app (an order notice, a shift report), POST JSON with \`Accept: application/json\` to a form: ${sectionUrl(site, 'server')}. In a form's settings, its owner can turn on "Posts from my server or app" so posts without a browser don't count as a spam sign.
- React apps: \`npm install @sendm8/react\`. Same \`useForm\` and \`ValidationError\` as \`@formspree/react\`, field errors included. Also render one \`<ValidationError>\` without a \`field\`, for errors that aren't about a field.
- Submissions go to the form's owner. sendm8 is not an API for emailing other people: in \`/f/{email}\` the address is the owner's, never a recipient's, and throwaway domains (yopmail, mailinator…) and reserved ones (example.com, *.test…) are refused. For invitations, receipts or password resets, use an email API such as Resend.
- Forms are created by a person in the dashboard at ${site.url}/app. There's no API key for creating forms.

Sign-up lists are the other thing sendm8 does, for a waitlist, an early-access list or a newsletter box. The form posts to \`${site.url}/l/\` instead of \`/f/\`. sendm8 keeps each email address, with a place on the list, and never emails anyone on a list: no welcome email, no double opt-in, no unsubscribe confirmation and no newsletter. Never tell the user it will. The owner sees the people in the dashboard, removes anyone who asks, and exports the list as CSV to write to them from their own email tool. Full setup steps for a coding agent: ${site.url}/setup-waitlist.md

\`\`\`html
<form action="${site.url}/l/you@example.com" method="POST">
  <input type="email" name="email" placeholder="Your email" required>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button type="submit">Join the waitlist</button>
</form>
\`\`\`

Key facts for sign-up lists:

- Endpoint: \`POST ${site.url}/l/{listId}\` for a list made in the dashboard (no confirmation step), or \`POST ${site.url}/l/{email}\` with no account. On \`/l/{email}\`, the first sign-up creates the list and emails that owner address one confirmation link (subject "Confirm your sign-up list"); sign-ups are kept while it waits, up to ${limits.subscribersPerUnconfirmedList}. \`/f/{email}\` and \`/l/{email}\` are separate endpoints: one address can have one form and one list.
- \`email\` is the only required field (matched in any case). \`name\`, up to 10 other fields and a \`_consent\` text (what the person agreed to, kept as their consent record with the time, the page and a hash of the IP address) are kept too. Throwaway addresses are refused with \`422 invalid_fields\` (field code \`disposable_email\`).
- JSON success (send \`Accept: application/json\`): \`{ "ok": true, "position": 1204, "count": 1204 }\`. \`position\` is the person's place on the list, \`count\` how many are on it. A repeat sign-up from the same inbox (+tags and Gmail dots count as the same) is a success that returns its original \`position\`. While a \`/l/{email}\` list waits for its owner, a success also has \`"pending": "confirmation"\`, a \`message\` and a \`status_url\`, which work as on forms. Failure: \`{ "ok": false, "error": { "code": "…", "message": "…" } }\`; list codes include \`list_not_found\`, \`list_full\`, \`list_paused\` and \`list_waiting\`.
- \`GET ${site.url}/l/{listId or email}/count\` returns \`{ "ok": true, "count": 1204 }\` to any site, cached for 60 seconds, once the list is live (404 \`list_not_found\` while a \`/l/{email}\` list waits for confirmation).
- Test sign-ups: \`_test=1\` in the body or the header \`X-Sendm8-Test: 1\`. The sign-up is checked like a real one, nobody is added, and the answer is JSON with \`"test": true\`. Unlike on a form, a test never creates a \`/l/{email}\` list: to start one, send one real sign-up.
- There's no public "remove me" link and no API key. People who want to be removed ask the owner, who removes them in the dashboard. Lists are made and managed by a person in the dashboard at ${site.url}/app/lists. Lists hold ${limits.subscribersPerList.toLocaleString('en-US')} people each in an account (${limits.subscribersPerUnclaimedList.toLocaleString('en-US')} for a confirmed \`/l/{email}\` list until the owner signs in). Details: ${site.url}/docs/lists.md`;
}

/**
 * /setup.md: the whole job for a coding agent, start to finish, as a skill (front matter, then steps).
 * An agent can follow it as it is, or save it as SKILL.md; builder guides tell agents to read it.
 * It matches plugins/sendm8/skills/contact-form/SKILL.md, apart from the `_via` value.
 */
export function renderSetupMd(site: SiteInfo): string {
  const endpoint = `${site.endpointBase}OWNER_EMAIL`;
  return `---
name: sendm8-contact-form
description: Add a working contact form (or any HTML form that should email its owner) to a website using sendm8, a free form backend that needs no server code, account or API key. Use when the user asks for a contact, enquiry, quote or booking form on a static or frontend-only site, or when an existing form's submit handler doesn't actually send anything. For a waitlist or newsletter sign-up, use ${site.url}/setup-waitlist.md instead.
---

# Add a contact form with sendm8

sendm8 receives form posts and emails them to the site's owner. The form posts straight from the browser to \`${endpoint}\`, so there's nothing to deploy, no account to create and no secret to store. To use this as a skill, save it as \`SKILL.md\` in a folder named \`sendm8-contact-form\`.

This is for forms that send their owner what people write. For a waitlist or a newsletter sign-up, don't use it: follow ${site.url}/setup-waitlist.md. That's a sign-up list, a different endpoint (\`/l/\`), and sendm8 never emails anyone on it.

## Before writing code

1. Ask the user which email address should receive the messages, unless they've already said. Never invent one, and never use the visitor's address: the address in the URL is the owner's, and sendm8 only ever emails that owner.
2. Find the existing form, if there is one. Keep its design, fields and copy. Most of the fix is the \`action\`, the \`name\` attributes and the submit handler.

## The form

Plain HTML (works with no JavaScript):

\`\`\`html
<form action="${endpoint}" method="POST">
  <label>Name <input name="name" required></label>
  <label>Email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="setup">
  <button type="submit">Send</button>
</form>
\`\`\`

Rules:
- Every field needs a \`name\`. Browsers don't send unnamed fields.
- Name the visitor's address field \`email\` so the owner can reply straight to them.
- Keep the \`_gotcha\` honeypot: bots fill it, people never see it. Keep \`_via\` as written: it only tells sendm8 which guide was used.
- Optional: \`<input type="hidden" name="_next" value="https://the-site/thanks">\` sends visitors to the site's own thank-you page after a plain post.

## In React, Next.js, Vue, Svelte or an AI-built app

Post with \`fetch\` so the visitor stays on the page, and so it works inside builder previews, which show the site in a frame. Send \`FormData\`, ask for JSON, and don't set \`Content-Type\`:

\`\`\`ts
const res = await fetch("${endpoint}", {
  method: "POST",
  body: new FormData(form),
  headers: { Accept: "application/json" },
});
const result = await res.json();
// Success: { ok: true, id }. Failure: { ok: false, error: { code, message } }.
// error.message is a plain sentence that can be shown to the visitor as it is.
\`\`\`

Disable the button while sending, replace the form with a thank-you message when \`result.ok\` is true, and show \`result.error.message\` otherwise. In Next.js the component needs \`"use client"\`. For React there's also \`@sendm8/react\` (same API as \`@formspree/react\`).

Don't add a server route, database table, serverless or Edge function, Resend, or any secret for this. If the site sets a Content-Security-Policy, add \`${site.url}\` to \`connect-src\` (and to \`form-action\` for a plain post).

## After the code

Send one test submission to the endpoint: a POST with \`Accept: application/json\`, \`"_test": 1\`, the owner's address in \`email\`, a short message saying it's a setup test, and the site's domain in \`_site\` (like \`yourstudio.com\`), so the confirmation email can say which site it's for. That sets the form up and sends the owner the confirmation email, without leaving a test message in their inbox. Check \`outcome\` in the response: for a new endpoint it should be \`"waiting"\`. If it's \`"refused"\`, \`"held"\` or \`"spam"\`, \`message\` says why and nothing was set up: fix it and test again. Keep the \`status_url\` from the response.

Then end your reply with this step, in plain words, because nothing is delivered until the owner does it and it's easy to miss:

> Check OWNER_EMAIL for an email from sendm8 titled "Confirm form submissions" (look in spam too). Click "Confirm and deliver", then "Yes, deliver them". Anything sent through the form before then will arrive straight after.

To find out whether they've confirmed, \`GET\` the \`status_url\` rather than sending another test. It answers with JSON:

\`\`\`json
{ "status": "pending", "confirmation_sent_at": "2026-12-20T15:02:11.000Z", "can_resend_at": "2026-12-21T15:02:11.000Z", "confirmation_bounced": false }
\`\`\`

\`status\` is \`"active"\` once they've confirmed, and \`"declined"\` if they chose "Not me". While it's \`"pending"\`, remind them to click the link in their inbox, then check again. If \`confirmation_bounced\` is \`true\`, the email couldn't be delivered: ask the user to check the address, and if it was wrong, use the right one in the form and send the test again. The link works for this form only, for 7 days.

If you read the owner's inbox yourself (an agent mailbox), don't click the link for them: tell your human about it, with the link, and let them confirm.

Also tell the user:
- Signing in at ${site.url}/app with the same address gives a dashboard, spam folder, CSV export, and delivery to Discord, Slack, Telegram or webhooks. It's optional.
- Limits are at ${site.url}/pricing/.

For anything else (file uploads, redirects, webhooks), read ${site.url}/llms.txt.

## Waitlists and newsletter sign-ups

These aren't forms. Follow ${site.url}/setup-waitlist.md: it posts to a sign-up list at \`${site.url}/l/OWNER_EMAIL\`, which keeps the addresses and never emails them.
`;
}

/**
 * /setup-waitlist.md: the same job as /setup.md for a sign-up list (a waitlist or newsletter box at /l/), as a
 * skill. It matches plugins/sendm8/skills/waitlist/SKILL.md.
 */
export function renderWaitlistSetupMd(site: SiteInfo): string {
  const endpoint = `${site.url}/l/OWNER_EMAIL`;
  return `---
name: sendm8-waitlist
description: Add a working waitlist, early-access or newsletter sign-up form to a website using sendm8 sign-up lists, which keep the addresses people sign up with and never email them. No server code, database, account or API key. Use when the user asks for a waitlist, "notify me when we launch", early-access or newsletter sign-up box, or when an existing sign-up form doesn't actually store anything. Not for contact forms: use ${site.url}/setup.md for those.
---

# Add a waitlist with sendm8

A sendm8 sign-up list keeps the email addresses people give it, each with a place on the list. The sign-up form posts straight from the browser to \`${endpoint}\`, so there's nothing to deploy, no database table and no secret to store. To use this as a skill, save it as \`SKILL.md\` in a folder named \`sendm8-waitlist\`.

sendm8 never emails anyone on a list: no welcome email, no double opt-in, no unsubscribe confirmation and no newsletter. Never tell the user it will, and don't build a confirmation step around it. The owner exports the list as CSV and writes to people from their own email tool (Buttondown, Mailchimp, Resend or similar), which also handles unsubscribes.

## Before writing code

1. Ask the user for their own email address, unless they've already said. It owns the list, and it's the only address sendm8 emails about it: one confirmation link, then a daily count of sign-ups. Never invent one, and never use a visitor's address.
2. If the user already has a sendm8 account, they can make the list in the dashboard instead (${site.url}/app/lists, **New list**) and give you its id, like \`w8t4n6p2cd\`. Then use \`${site.url}/l/LIST_ID\`: it takes sign-ups straight away, with no confirmation step.
3. Find the existing sign-up form, if there is one. Keep its design and copy. Most of the fix is the \`action\`, the \`name\` attributes and the submit handler.

## The sign-up form

Plain HTML (works with no JavaScript):

\`\`\`html
<form action="${endpoint}" method="POST">
  <label>Email <input name="email" type="email" required></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button type="submit">Join the waitlist</button>
</form>
\`\`\`

Rules:
- \`email\` is the only required field, and it must be named \`email\` (any case). Add \`name\` and up to 10 other fields if the user wants them: each becomes a column in the export.
- Keep the \`_gotcha\` honeypot: bots fill it, people never see it.
- For a newsletter, add a required checkbox that sends what the person agrees to as \`_consent\`. sendm8 keeps it, with the time and the page, as the consent record:

\`\`\`html
<label>
  <input type="checkbox" name="_consent" value="Send me product news. I can unsubscribe at any time." required>
  Send me product news. I can unsubscribe at any time.
</label>
\`\`\`

- After a plain post, people land on sendm8's thank-you page, which shows their place on the list. \`<input type="hidden" name="_next" value="https://the-site/thanks">\` sends them to the site's own page instead; it must be on the same site as the form.

## In React, Next.js, Vue, Svelte or an AI-built app

Post with \`fetch\` so the person stays on the page. Send \`FormData\`, ask for JSON, and don't set \`Content-Type\`:

\`\`\`ts
const res = await fetch("${endpoint}", {
  method: "POST",
  body: new FormData(form),
  headers: { Accept: "application/json" },
});
const result = await res.json();
// Success: { ok: true, position, count }. position is their place on the list, from 1.
// Failure: { ok: false, error: { code, message } }. error.message can be shown as it is.
\`\`\`

Disable the button while sending. When \`result.ok\` is true, replace the form with a message such as \`You're number \${result.position.toLocaleString()} on the waitlist.\` Someone already on the list gets their first place back, so the same message works. Otherwise show \`result.error.message\`. In Next.js the component needs \`"use client"\`.

To show how many have signed up, \`GET ${endpoint}/count\` returns \`{ "ok": true, "count": 1204 }\`. Any site can read it, and it's cached for 60 seconds. Until the owner confirms a new list it answers 404, so only show the number when \`ok\` is true.

Don't add a server route, database table, serverless or Edge function, or email-sending code for this. If the site sets a Content-Security-Policy, add \`${site.url}\` to \`connect-src\` (and to \`form-action\` for a plain post).

## After the code

If you used \`/l/LIST_ID\` from the dashboard, check the form with a test sign-up: a POST with \`Accept: application/json\`, \`"_test": 1\` and the owner's address in \`email\`. It's checked like a real one, nobody is added, and the answer has \`"test": true\`. That's all: the list is already live.

If you used \`/l/OWNER_EMAIL\`, the list doesn't exist until its first real sign-up, and a \`_test\` sign-up never creates it. Send one real sign-up: a POST with \`Accept: application/json\`, the owner's own address in \`email\`, and the site's domain in \`_site\` (like \`yourstudio.com\`), so the confirmation email can say which site the list is for. The response should have \`"ok": true\`, \`"position": 1\` and \`"pending": "confirmation"\`. If it has \`"ok": false\`, \`error.message\` says why: fix it and try again. Keep the \`status_url\` from the response. The owner stays on the list as number 1 and can remove themselves later.

Then end your reply with this step, in plain words, because the list isn't live until the owner does it:

> Check OWNER_EMAIL for an email from sendm8 titled "Confirm your sign-up list" (look in spam too). Click "Confirm the list", then "Yes, it's mine". Sign-ups are kept while you wait, up to ${limits.subscribersPerUnconfirmedList}.

To find out whether they've confirmed, \`GET\` the \`status_url\` rather than signing up again. \`status\` is \`"pending"\` until they confirm, then \`"active"\`, or \`"declined"\` if they said the list isn't theirs (which deletes its sign-ups). If \`confirmation_bounced\` is \`true\`, the address can't receive mail: ask the user for the right one.

If you read the owner's inbox yourself (an agent mailbox), don't click the link for them: tell your human about it, with the link, and let them confirm.

Also tell the user:
- sendm8 never emails the people on the list. To write to them, they sign in at ${site.url}/app with the same address, export the list as CSV, and import it into the tool they send with.
- There's no public "remove me" link. When someone asks to be removed, the owner removes them in the dashboard.
- On days people sign up, the owner gets one email with the count. Limits are at ${site.url}/pricing/.

For anything else (spam protection, error codes, what the list keeps), read ${site.url}/docs/lists.md and the list sections linked from ${site.url}/llms.txt.
`;
}

/** The llmstxt.org index: what sendm8 is, the key facts, and a link to each section, by group. */
export function renderLlmsTxt(site: SiteInfo, sections: (DocsSectionMarkdown & { summary?: string; group?: string })[], groups: DocsGroupInfo[] = []): string {
  const link = (s: DocsSectionMarkdown & { summary?: string }) => `- [${s.title}](${sectionUrl(site, s.id)})${s.summary ? `: ${s.summary}` : ''}`;
  const grouped = groups.length
    ? groups
        .map((g) => {
          const items = sections.filter((s) => s.group === g.id);
          return items.length ? `## ${g.title} (\`${g.path}\`)\n\n${g.summary}\n\n${items.map(link).join('\n')}` : '';
        })
        .filter(Boolean)
        .join('\n\n')
    : `## Sections\n\n${sections.map(link).join('\n')}`;
  return `${preamble(site)}

## Docs

- [Setup for coding agents: contact form](${site.url}/setup.md): the whole job for a form, start to finish, as a skill file you can follow or save as SKILL.md.
- [Setup for coding agents: waitlist or newsletter sign-up](${site.url}/setup-waitlist.md): the same for a sign-up list.
- [All docs in one file](${site.url}/llms-full.txt): every section below, in order.

${grouped}

## Optional

- [Self-hosting](${site.repo}/blob/main/docs/self-hosting.md): run your own copy on Cloudflare.
- [Webhook payloads and signatures](${site.repo}/blob/main/docs/webhooks.md)
- [Pricing and fair-use limits](${site.url}/pricing/)
`;
}

export function renderSectionMarkdown(site: SiteInfo, section: DocsSectionMarkdown): string {
  return `# ${section.title}

Part of the ${site.name} docs: ${site.url}/docs/#${section.id}. Index for AI assistants: ${site.url}/llms.txt

${section.markdown}
`;
}

export function renderLlmsFullTxt(site: SiteInfo, sections: DocsSectionMarkdown[]): string {
  const body = sections.map((s) => `## ${s.title}\n\n${s.markdown.replace(/^(#{2,5}) /gm, '#$1 ')}`).join('\n\n---\n\n');
  return `${preamble(site)}

Human-readable version: ${site.url}/docs

${body}
`;
}
