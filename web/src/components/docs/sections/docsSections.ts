/**
 * The docs' sections, in order. Drives the sidebar, the "Bay 01" numbers, the anchors, and the
 * Markdown docs for AI assistants (/llms.txt), where `summary` describes each section.
 *
 * sendm8 does two different things, so the sections come in two groups: forms (/f/), which deliver
 * messages to their owner, and lists (/l/), which keep sign-ups and never email anyone on them. A group's
 * sections stay together, forms first.
 */
import { site } from '../../../config/site';

export const docsGroups = [
  { id: 'forms', title: 'Forms', path: '/f/', summary: 'A form sends you what people write: by email, Discord, Slack, Telegram or webhook.' },
  { id: 'lists', title: 'Lists', path: '/l/', summary: 'A list keeps the email addresses people sign up with, for a waitlist or a newsletter. sendm8 never emails them.' },
] as const;

export type DocsGroupId = (typeof docsGroups)[number]['id'];

export const docsSections = [
  { id: 'basic-form', group: 'forms', title: 'The basic form', summary: 'Point an HTML form at your endpoint, with examples for React, Vue, Astro and Next.js.' },
  { id: 'zero-signup', group: 'forms', title: 'No signup: email in the URL', summary: 'Use /f/you@example.com with no account, confirm once by email, and claim the form later.' },
  { id: 'fields', group: 'forms', title: 'Special fields', summary: 'Formspree-compatible underscore fields: _replyto, _subject, _next, _gotcha and _cc.' },
  { id: 'ajax', group: 'forms', title: 'AJAX / fetch', summary: 'Submit with fetch and Accept: application/json. Response shapes and every HTTP status code.' },
  { id: 'ajax-helper', group: 'forms', title: 'AJAX without writing JavaScript', summary: 'The /s/v1.js helper: data-sendm8 attributes, success and error messages, and events.' },
  { id: 'redirects', group: 'forms', title: 'Redirects & thank-you page', summary: 'Where visitors land after a normal post, and why _next has to stay on your own site.' },
  { id: 'spam', group: 'forms', title: 'Spam protection', summary: 'Honeypots, automatic spam scoring, Turnstile challenges and allowed domains.' },
  { id: 'uploads', group: 'forms', title: 'File uploads', summary: 'Accept files with multipart forms, size limits, and how files reach you.' },
  { id: 'discord', group: 'forms', title: 'Connect Discord', summary: 'Send every submission to a Discord channel with a webhook: no bot to host, a test button, and spam filtered out before anything is posted.' },
  { id: 'byok', group: 'forms', title: 'Connect Resend (BYOK)', summary: 'Send notification emails from your own domain with your own Resend API key.' },
  { id: 'webhooks', group: 'forms', title: 'Webhooks', summary: 'Receive submissions as signed JSON: payload, signature verification and retries.' },
  { id: 'formspree', group: 'forms', title: 'Moving from Formspree', summary: 'Migrate existing Formspree forms: URL changes, fetch and React code, and a prompt for AI assistants.' },
  { id: 'server', group: 'forms', title: 'From a server or app', summary: 'Send yourself a notification from your own code: a JSON post, reply_to, and the setting for forms a server posts to.' },
  {
    id: 'lists',
    group: 'lists',
    title: 'Add a sign-up list',
    summary:
      'A list collects waitlist and newsletter sign-ups at /l/ and never emails the people on it. When to use a list instead of a form, a sign-up form to copy, the two kinds of list endpoint, confirming a no-account list, the thank-you page and test sign-ups.',
  },
  {
    id: 'list-responses',
    group: 'lists',
    title: 'Sign-up responses and the count',
    summary: 'Sign people up with fetch and show “You’re number 1,204”: the JSON response (position, count, pending, status_url), repeat sign-ups, the public count and every error code.',
  },
  {
    id: 'list-fields',
    group: 'lists',
    title: 'Fields, consent and spam',
    summary: 'What a list keeps from each sign-up, a consent record with _consent, and the spam checks a list runs: honeypot, Turnstile, allowed domains and rate limits.',
  },
  {
    id: 'list-people',
    group: 'lists',
    title: 'Export, removals and the daily summary',
    summary: 'See who signed up, export the list as CSV for your own email tool, handle removal and unsubscribe requests, and the daily count sendm8 emails you.',
  },
  {
    id: 'list-limits',
    group: 'lists',
    title: 'List limits and what’s kept',
    summary: 'How many people a list holds, what happens when it’s full, and how long sign-ups are kept.',
  },
] as const satisfies readonly { id: string; group: DocsGroupId; title: string; summary: string }[];

export type DocsSectionId = (typeof docsSections)[number]['id'];

/** Id, bay number and title for a section heading. */
export const sec = (id: DocsSectionId) => {
  const i = docsSections.findIndex((s) => s.id === id);
  return { id, no: i + 1, title: docsSections[i].title };
};

/** The group a section belongs to. */
export const groupOf = (id: DocsSectionId) => {
  const group = docsSections.find((s) => s.id === id)!.group;
  return docsGroups.find((g) => g.id === group)!;
};

/** The example form endpoint used in every code sample. */
export const FORM = `${site.endpointBase}k3x9q2m7ab`;

/** Where sign-up lists take sign-ups. */
export const LIST_BASE = `${site.url}/l/`;
/** The example list endpoint used in every list sample. */
export const LIST = `${LIST_BASE}w8t4n6p2cd`;
