import { LIMITS } from '../limits';
import { fmt, limits, site } from '../site';
import type { Guide } from './types';

/** The no-account endpoint every snippet uses. Readers swap in their own address. */
const EMAIL = `${site.endpointBase}you@example.com`;
const HELPER = `${site.url}/s/v1.js`;
const unclaimed = fmt.n(LIMITS.submissionsPerUnclaimedFormPerMonth);
const perForm = fmt.n(limits.submissionsPerFormPerMonth);

const htmlForm = (indent = '', via = 'guide') =>
  `
<form action="${EMAIL}" method="POST">
  <label>Your email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <!-- Honeypot: people never see it, bots fill it in -->
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="${via}">
  <button>Send</button>
</form>`
    .split('\n')
    .map((l) => (l ? indent + l : l))
    .join('\n');

/** Paragraphs several platform guides share, so the facts are written once. */
const confirmStep = `The first time anyone submits, sendm8 stores the message and emails <code>you@example.com</code> (well, your address) one confirmation link. Click it and that message, plus anything that arrived meanwhile, is delivered. After that, submissions just arrive.`;
const limitsPara = `A no-account endpoint keeps up to ${unclaimed} submissions a month and delivers by email. Sign in with the same address and the form moves into your account: ${perForm} submissions a month, a dashboard inbox with search and CSV export, and Discord, Slack, Telegram or webhook delivery.`;

const uploadsPara = `To accept files, add <code>enctype="multipart/form-data"</code> to the form and use a normal <code>&lt;input type="file"&gt;</code>. Each file can be up to ${limits.fileUploadMb} MB, with ${limits.submissionUploadMb} MB and ${LIMITS.maxFilesPerSubmission} files per submission. Files are stored with the submission, and your notification links to them rather than attaching them, so nobody’s inbox fills up.`;

/**
 * AI website builders (Lovable, Bolt, v0) all write a React form that posts nowhere. These guides
 * share one prompt to give the builder's AI and one component to check its work against.
 */
const builderPrompt = (noBackend: string, via: string) =>
  `
Make the contact form send messages to my inbox using sendm8, a free form backend.
Docs: ${site.url}/setup.md

- Endpoint: ${EMAIL}
  It needs no API key and no account. It isn't a secret, so don't store it as one.
- On submit, call preventDefault, then POST new FormData(form) to the endpoint with
  fetch and the header "Accept: application/json". Don't set Content-Type.
- Every input needs a name attribute: name, email, message. Keep the visitor's
  email field named "email" so my replies go to them.
- Add these two hidden fields to the form, exactly as written (a honeypot that bots
  fill in, and a label for which guide this came from):
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="${via}">
- The response is JSON. If ok is true, replace the form with "Thanks! Your message
  is on its way." Otherwise show error.message from the response above the button.
  If fetch itself throws, show a short "Couldn't send, please try again" message.
- Disable the button while sending.
- ${noBackend}
- Keep the existing design, fields and copy.`;

/**
 * For sites an agent publishes as static HTML (deed.page, surge.sh, Firebase Hosting): a plain form post,
 * and the agent sends the first test itself so the owner gets the confirmation email straight away.
 */
const staticPrompt = (extra: string, via: string) =>
  `
Add a contact form to this site that emails me, using sendm8, a free form backend.
Instructions: ${site.url}/setup.md

- Form action: ${EMAIL} with method="POST".
  It needs no API key, account or server code, and it isn't a secret.
- Fields: name, email and message, each with a name attribute. Keep the visitor's
  email field named "email" so my replies go to them.
- Add these two hidden fields exactly as written (a honeypot that bots fill in,
  and a label for which guide this came from):
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="${via}">
- ${extra}
- Style it to match the site. After publishing, send one test message through the
  form, then remind me to click the confirmation link sendm8 emails me.`;

const builderForm = (useClient: boolean) =>
  `${useClient ? '\n"use client";\n' : ''}
import { useState, type FormEvent } from "react";

const ENDPOINT = "${EMAIL}";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        body: new FormData(event.currentTarget),
        headers: { Accept: "application/json" },
      });
      const result = await res.json();
      if (result.ok) {
        setStatus("sent");
        return;
      }
      setError(result.error.message);
    } catch {
      setError("Couldn't send, please try again.");
    }
    setStatus("idle");
  }

  if (status === "sent") return <p>Thanks! Your message is on its way.</p>;

  return (
    <form onSubmit={onSubmit}>
      <label>Name <input name="name" required /></label>
      <label>Email <input name="email" type="email" required /></label>
      <label>Message <textarea name="message" required /></label>
      <input type="text" name="_gotcha" style={{ display: "none" }} tabIndex={-1} autoComplete="off" />
      <input type="hidden" name="_via" value="guide" />
      {error && <p role="alert">{error}</p>}
      <button disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send"}</button>
    </form>
  );
}`;

/** Line numbers in builderForm to highlight: the endpoint and the Accept header. */
/** The same submit handler for pages that aren't React: Muse, Freebuff and WorkBuddy often write plain HTML and JavaScript. */
const fetchHandler = `
const form = document.querySelector("#contact");
const status = form.querySelector(".status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const res = await fetch("${EMAIL}", {
    method: "POST",
    body: new FormData(form),
    headers: { Accept: "application/json" },
  });
  const result = await res.json();
  if (result.ok) form.replaceWith("Thanks! Your message is on its way.");
  else status.textContent = result.error.message;
});`;

const builderHighlight = (useClient: boolean) => (useClient ? [5, 19] : [3, 17]);

const builderCheck = `Check three things: the URL in <code>fetch</code> is your endpoint, the <code>Accept: application/json</code> header is there, and every field has a <code>name</code>. Browsers only send named fields, so a missing <code>name</code> is the usual reason a field never arrives. If the AI kept a form library such as react-hook-form, that’s fine too: it can send the values as JSON with <code>Content-Type: application/json</code>, which sendm8 also accepts.`;

const previewFrame = `A plain HTML post would also work on the published site, but the editor shows your app inside a frame, and sendm8’s thank-you page won’t load inside one. That’s why the prompt asks for <code>fetch</code>: the visitor stays on your page in the preview and on the live site alike.`;

const allowedDomainsPara = (hosts: string) =>
  `An email endpoint accepts posts from any site, so the preview and the published app both work as they are. If you later switch to a dashboard form and set allowed domains, add every address the app runs on: ${hosts}. Anything else gets a <code>403</code> with the message “This form doesn’t accept submissions from this website.”`;

const cspPara = `If your app sets a Content-Security-Policy, allow <code>https://sendm8.com</code> in <code>connect-src</code>, or the browser blocks the request before it leaves the page.`;

export const platformGuides: Guide[] = [
  {
    slug: 'html-contact-form',
    kind: 'platform',
    name: 'Plain HTML',
    h1: 'A working HTML contact form, with no backend',
    title: 'HTML contact form that emails you, no backend',
    description: 'Copy a plain HTML contact form that sends submissions to your inbox. No server, no PHP, no JavaScript and no signup. Free and open source.',
    intro: 'An HTML form can’t send email by itself: it needs somewhere to post to. Point it at sendm8 and every submission lands in your inbox, with spam filtered out. No server, no PHP and no JavaScript required.',
    blocks: [
      { h2: 'The form' },
      { p: 'Paste this into any page and change <code>you@example.com</code> to your own address. That’s the whole setup.' },
      { code: htmlForm(), lang: 'html', filename: 'contact.html', highlight: [1] },
      { p: 'Every field with a <code>name</code> is delivered under that name, so add phone numbers, dropdowns or checkboxes the same way. Keep your own CSS: sendm8 never touches your page.' },
      { h2: 'What happens when someone submits' },
      { steps: [confirmStep, 'The visitor is sent to a plain thank-you page with a link back to your site. To send them to your own page instead, add a hidden <code>_next</code> field (below).', 'You get an email for each submission. Hitting reply answers whoever wrote in, because their <code>email</code> field becomes the Reply-To.'] },
      { h2: 'Your own thank-you page' },
      { p: 'Add a hidden field with the full address of a page on the same site. sendm8 answers the post with a redirect there, so refreshing never sends the form twice.' },
      { code: `<input type="hidden" name="_next" value="https://yoursite.com/thanks.html">\n<input type="hidden" name="_subject" value="New message from yoursite.com">`, lang: 'html', filename: 'contact.html' },
      { p: '<code>_subject</code> sets the subject line of the email you get. Both fields are removed before the submission is stored. To redirect to a different domain, sign in and add it to the form’s allowed domains first; that stops anyone using your form as an open redirect.' },
      { h2: 'Staying on the page' },
      { p: `If you’d rather show a message without leaving the page, add the helper script and a <code>data-sendm8</code> attribute. It sends the form in the background and swaps in your message. With JavaScript off, the form still posts normally.` },
      { code: `<script src="${HELPER}" defer></script>\n<form action="${EMAIL}" method="POST"\n      data-sendm8 data-sendm8-success="Thanks! I’ll get back to you soon.">`, lang: 'html', filename: 'contact.html', highlight: [1, 3] },
      { h2: 'Spam' },
      { p: `The hidden <code>_gotcha</code> field catches the simplest bots. Behind it, every submission is rate-limited (${limits.ratePerIpPerMinute} a minute per visitor), scored for links, known spam phrases and gibberish, and checked by a small AI model. Spam goes to a folder you can review instead of your inbox.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Can an HTML form send an email without a server?', a: 'Not on its own. The browser can only post the form somewhere. A form backend such as sendm8 receives the post and emails it to you, so you don’t need a server or PHP.' },
      { q: 'Why not use mailto: as the form action?', a: 'A mailto: action opens the visitor’s email app instead of sending anything, and does nothing for people without one set up. Posting to a form backend works in every browser and needs nothing from the visitor.' },
      { q: 'Does the form need JavaScript?', a: 'No. A normal form post works with JavaScript turned off. The helper script is optional and only changes what the visitor sees after sending.' },
    ],
    related: { docs: ['basic-form', 'zero-signup', 'fields', 'redirects', 'spam'], vs: ['formsubmit', 'web3forms'] },
  },
  {
    slug: 'github-pages-contact-form',
    kind: 'platform',
    name: 'GitHub Pages',
    h1: 'Add a contact form to a GitHub Pages site',
    title: 'Contact form for GitHub Pages, free and no backend',
    description: 'GitHub Pages only serves static files, so forms need somewhere to post. Add a free contact form that emails you, with spam filtering and no signup.',
    intro: 'GitHub Pages serves static files and nothing else, so there’s no server to receive a form. You don’t need one: point the form at sendm8 and submissions are emailed to you. It works the same on a user site, an organisation site or a project site.',
    blocks: [
      { h2: 'Add the form' },
      { p: 'Create a page in your repository, for example <code>contact.html</code> at the root (or <code>docs/contact.html</code> if you publish from <code>/docs</code>), and paste the form. Change <code>you@example.com</code> to the address you want messages sent to.' },
      { code: htmlForm(), lang: 'html', filename: 'contact.html', highlight: [1] },
      { p: 'Commit and push. Once GitHub has rebuilt the site, open the page and send yourself a test message.' },
      { h2: 'Confirm your address once' },
      { steps: [confirmStep, 'Messages reach you from <code>notify@sendm8.com</code>, with the visitor’s address set as Reply-To.', 'Nothing else to set up: there are no keys to keep out of your public repository, because the endpoint only ever delivers to the confirmed address.'] },
      { note: 'Your email address is in the page source, which anyone can read on a public repository. If that bothers you, sign in, create a form in the dashboard and use its id instead: <code>https://sendm8.com/f/k3x9q2m7ab</code>. The address stays in your account.', title: 'Prefer not to publish your address?', kind: 'info' },
      { h2: 'Using Jekyll on GitHub Pages' },
      { p: 'GitHub Pages builds with Jekyll by default, and Jekyll passes raw HTML in Markdown straight through. So you can paste the form into <code>contact.md</code> under its front matter, or save it as <code>_includes/contact-form.html</code> and use <code>{% include contact-form.html %}</code> wherever you want it. The <a href="/guides/jekyll-contact-form/">Jekyll guide</a> covers that in more detail.' },
      { h2: 'Send visitors back to your site' },
      { p: 'Without anything extra, visitors see a short thank-you page with a link back. To use your own page, add a <code>_next</code> field pointing at it. Because it’s on the same site as the form, it works without any settings.' },
      { code: `<input type="hidden" name="_next" value="https://username.github.io/thanks.html">`, lang: 'html', filename: 'contact.html' },
      { p: 'For a project site, the page lives under the repository name, such as <code>https://username.github.io/my-project/thanks.html</code>. A custom domain works the same way: use the full address your visitors see.' },
      { h2: 'Spam and limits' },
      { p: `GitHub Pages sites get found by bots like any other site. The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission, and anything flagged waits in a spam folder rather than your inbox.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Does GitHub Pages support forms?', a: 'GitHub Pages hosts the form’s HTML but can’t receive submissions, because it only serves static files. Point the form’s action at a form backend like sendm8 to receive them.' },
      { q: 'Is it safe to put the endpoint in a public repository?', a: 'Yes. The endpoint can only deliver to the address that confirmed it, so someone copying it can only send you messages. Spam filtering and rate limits still apply.' },
      { q: 'Does it work with a custom domain on GitHub Pages?', a: 'Yes. The form posts to sendm8 from whatever domain the page is on. Use your custom domain in any _next redirect.' },
    ],
    related: { docs: ['basic-form', 'zero-signup', 'redirects', 'spam'], vs: ['formspree', 'formsubmit'] },
  },
  {
    slug: 'astro-contact-form',
    kind: 'platform',
    name: 'Astro',
    h1: 'Contact form for an Astro site',
    title: 'Astro contact form without a server or adapter',
    description: 'Add a contact form to a static Astro site with no adapter, API route or server. Submissions are emailed to you, with optional fetch for an inline message.',
    intro: 'A static Astro build has no server to handle a POST, and adding an adapter just for one form is a lot of machinery. Post the form to sendm8 instead: it works with output: "static", needs no API route, and keeps working with JavaScript off.',
    blocks: [
      { h2: 'A component for the form' },
      { p: 'Create a component and use it on any page. Change <code>you@example.com</code> to your own address.' },
      {
        code: `
---
// src/components/ContactForm.astro
const endpoint = "${EMAIL}";
---
<form action={endpoint} method="POST">
  <label>Your email <input name="email" type="email" required /></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off" />
  <input type="hidden" name="_via" value="guide" />
  <input type="hidden" name="_next" value={new URL("/thanks/", Astro.site).href} />
  <button>Send</button>
</form>`,
        lang: 'astro',
        filename: 'src/components/ContactForm.astro',
        highlight: [3, 10],
      },
      { p: 'The <code>_next</code> line sends visitors to your own <code>/thanks/</code> page and uses <code>site</code> from <code>astro.config.mjs</code>, so set that if you haven’t. Leave the line out and visitors see sendm8’s plain thank-you page instead.' },
      { h2: 'Confirm, then you’re done' },
      { steps: [confirmStep, 'Each submission arrives as an email with the visitor’s address as Reply-To.', `Because nothing runs on your side, it works the same on Netlify, Vercel, Cloudflare Pages or GitHub Pages, in <code>astro dev</code> and in production.`] },
      { h2: 'Show a message without leaving the page' },
      { p: 'Astro ships no JavaScript unless you ask, so add a small script to the component. It posts the form with <code>fetch</code> and asks for JSON back, and the form still posts normally if the script doesn’t run.' },
      {
        code: `
<script>
  const form = document.querySelector<HTMLFormElement>("form[action*='sendm8.com']")!;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const res = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    const result = await res.json();
    if (result.ok) form.replaceWith("Thanks! It’s on its way.");
    else alert(result.error.message);
  });
</script>`,
        lang: 'astro',
        filename: 'src/components/ContactForm.astro',
        highlight: [8],
      },
      { p: '<code>result.error.message</code> is a plain-English sentence you can show as it is, such as a rate-limit or a field that isn’t an email address. The <a href="/docs/ajax/">AJAX docs</a> list every response.' },
      { h2: 'Prefer not to put your address in the source?' },
      { p: 'Sign in and create a form in the dashboard. You get an id like <code>k3x9q2m7ab</code> to use instead of your address, plus allowed domains, Discord, Slack, Telegram and webhook delivery. Forms you’ve already made with your address move into your account when you sign in with it.' },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Do I need an Astro adapter or SSR for a contact form?', a: 'No. The form posts straight to sendm8, so it works with a fully static Astro build and no adapter, API route or server action.' },
      { q: 'Will it work with Astro view transitions?', a: 'A normal form post works either way. If you use the fetch script with the ClientRouter, run it on the astro:page-load event so it’s attached again after each navigation.' },
      { q: 'Can I use it from a React, Vue or Svelte island instead?', a: 'Yes. Any island can post to the same endpoint, either as a plain form or with fetch. For React there’s the @sendm8/react package.' },
    ],
    related: { docs: ['basic-form', 'ajax', 'redirects', 'spam'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'hugo-contact-form',
    kind: 'platform',
    name: 'Hugo',
    h1: 'Contact form for a Hugo site',
    title: 'Hugo contact form with a shortcode, no server',
    description: 'Add a contact form to a Hugo site with a shortcode. Submissions are emailed to you, with spam filtering, no server and no signup. Works on any host.',
    intro: 'Hugo builds plain static files, so a contact form needs somewhere to post. The tidy way is a shortcode: write the form once, then drop it into any Markdown page. Submissions go to sendm8 and arrive in your inbox.',
    blocks: [
      { h2: 'Why not paste HTML into Markdown?' },
      { p: 'Since Hugo 0.60, the Goldmark renderer leaves raw HTML out of Markdown unless you turn on <code>markup.goldmark.renderer.unsafe</code>. A shortcode avoids that setting and keeps the form in one place.' },
      { h2: 'Create the shortcode' },
      { p: 'Save this as <code>layouts/shortcodes/contact-form.html</code>. Change <code>you@example.com</code> to your own address, or set it in your site config as shown below.' },
      {
        code: `
{{ $endpoint := site.Params.formEndpoint | default "${EMAIL}" }}
<form action="{{ $endpoint }}" method="POST">
  <label>Your email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="guide">
  <input type="hidden" name="_next" value="{{ "thanks/" | absURL }}">
  <button>Send</button>
</form>`,
        lang: 'html',
        filename: 'layouts/shortcodes/contact-form.html',
        highlight: [1],
      },
      { p: 'Then use it in any content file:' },
      { code: `---\ntitle: "Contact"\n---\n\nGot a question? Send me a message.\n\n{{< contact-form >}}`, lang: 'markdown', filename: 'content/contact.md', highlight: [7] },
      { p: 'To keep the address in config instead of the template, add it to <code>hugo.toml</code>:' },
      { code: `[params]\n  formEndpoint = "${EMAIL}"`, lang: 'toml', filename: 'hugo.toml' },
      { h2: 'Confirm your address' },
      { steps: [confirmStep, 'The <code>_next</code> field sends visitors to <code>/thanks/</code> on your site, built from <code>baseURL</code>. Create that page, or remove the line to use sendm8’s plain thank-you page.', 'Messages arrive from <code>notify@sendm8.com</code>. Reply and you’re answering the visitor directly.'] },
      { h2: 'Themes that already have a contact form' },
      { p: 'Many Hugo themes ship a contact form with a configurable action, often a <code>params</code> entry named after Formspree. Set it to your sendm8 endpoint. sendm8 understands Formspree’s field names (<code>_replyto</code>, <code>_subject</code>, <code>_next</code>, <code>_gotcha</code>), so the theme’s form usually needs no other change.' },
      { h2: 'Taking file uploads' },
      { p: uploadsPara },
      { h2: 'Spam and limits' },
      { p: `Every submission is rate-limited, scored for spam signals and checked by a small AI model. Anything flagged goes to a spam folder rather than your inbox, and it’s deleted after ${limits.spamRetentionDays} days.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Why does my form disappear when I paste it into a Hugo Markdown file?', a: 'Hugo’s Goldmark renderer drops raw HTML by default. Put the form in a shortcode, or set markup.goldmark.renderer.unsafe to true in your config.' },
      { q: 'Does it work with Hugo themes that support Formspree?', a: 'Usually, yes. Set the theme’s form action to your sendm8 endpoint. The Formspree-style underscore fields work the same way.' },
      { q: 'Does it work on Netlify, Cloudflare Pages or GitHub Pages?', a: 'Yes. The form posts to sendm8 directly, so it works on any static host.' },
    ],
    related: { docs: ['basic-form', 'fields', 'redirects', 'spam'], vs: ['formspree', 'getform'] },
  },
  {
    slug: 'jekyll-contact-form',
    kind: 'platform',
    name: 'Jekyll',
    h1: 'Contact form for a Jekyll site',
    title: 'Jekyll contact form with an include, no server',
    description: 'Add a contact form to a Jekyll site with an include. Submissions are emailed to you, with spam filtering and no server. Works on GitHub Pages too.',
    intro: 'Jekyll builds a static site, so it has nowhere to receive a form. Put the form in an include, point it at sendm8, and every submission arrives in your inbox. It works anywhere Jekyll does, GitHub Pages included.',
    blocks: [
      { h2: 'Create the include' },
      { p: 'Save the form as <code>_includes/contact-form.html</code>. The endpoint comes from <code>_config.yml</code>, so you can change it in one place.' },
      {
        code: `
<form action="{{ site.form_endpoint }}" method="POST">
  <label>Your email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="guide">
  <input type="hidden" name="_next" value="{{ '/thanks/' | absolute_url }}">
  <button>Send</button>
</form>`,
        lang: 'liquid',
        filename: '_includes/contact-form.html',
        highlight: [1],
      },
      { code: `url: "https://yoursite.com"\nform_endpoint: "${EMAIL}"`, lang: 'yaml', filename: '_config.yml', highlight: [2] },
      { p: 'Change <code>you@example.com</code> to your own address. <code>absolute_url</code> builds the thank-you link from <code>url</code> (and <code>baseurl</code>, for project sites), so make sure those are set.' },
      { h2: 'Use it on a page' },
      { p: 'Jekyll’s kramdown passes HTML through, so the include works in Markdown and in layouts alike.' },
      { code: `---\nlayout: page\ntitle: Contact\npermalink: /contact/\n---\n\nSend me a message and I’ll get back to you.\n\n{% include contact-form.html %}`, lang: 'markdown', filename: 'contact.md', highlight: [9] },
      { p: 'Add a <code>thanks.md</code> with <code>permalink: /thanks/</code> for the page visitors land on, or remove the <code>_next</code> line to use sendm8’s plain thank-you page.' },
      { h2: 'Confirm your address once' },
      { steps: [confirmStep, 'Notifications come from <code>notify@sendm8.com</code>, with the visitor’s email as Reply-To.', 'Run <code>bundle exec jekyll serve</code> and the form works locally too: posts from localhost are always allowed.'] },
      { h2: 'Themes like Minima and Minimal Mistakes' },
      { p: 'Some themes have a contact form built in, often configured for Formspree. Point its action at your sendm8 endpoint. sendm8 accepts the same underscore fields (<code>_replyto</code>, <code>_subject</code>, <code>_next</code>, <code>_gotcha</code>, <code>_cc</code>), so the rest of the theme’s form can stay as it is.' },
      { h2: 'Taking file uploads' },
      { p: uploadsPara },
      { h2: 'Spam and limits' },
      { p: `The honeypot, rate limits, spam scoring and an AI check run on every submission. Flagged messages wait in a spam folder for ${limits.spamRetentionDays} days instead of reaching you.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Can Jekyll handle form submissions?', a: 'No. Jekyll only generates static pages. Post the form to a form backend such as sendm8, which receives the submission and emails it to you.' },
      { q: 'Will this work on GitHub Pages?', a: 'Yes. GitHub Pages builds Jekyll sites, and the form posts straight to sendm8, so nothing extra runs on GitHub.' },
      { q: 'Can I send submissions to Slack or Discord instead?', a: 'Yes, once you sign in. Create the form in the dashboard and add Discord, Slack, Telegram or webhook channels to it.' },
    ],
    related: { docs: ['basic-form', 'fields', 'redirects', 'spam'], vs: ['formspree', 'formsubmit'] },
  },
  {
    slug: 'eleventy-contact-form',
    kind: 'platform',
    name: 'Eleventy',
    h1: 'Contact form for an Eleventy (11ty) site',
    title: 'Eleventy (11ty) contact form without a function',
    description: 'Add a contact form to an Eleventy site with a reusable include and global data. Submissions are emailed to you, with no serverless function or signup.',
    intro: 'Eleventy outputs static HTML, so a form needs a backend to post to. Rather than writing a serverless function, point the form at sendm8: put the endpoint in global data, the form in an include, and use it on any page.',
    blocks: [
      { h2: 'Keep the endpoint in global data' },
      { code: `export default {\n  url: "https://yoursite.com",\n  formEndpoint: "${EMAIL}",\n};`, lang: 'js', filename: '_data/site.js', highlight: [3] },
      { p: 'Change <code>you@example.com</code> to your address. Using a CommonJS project? Write <code>module.exports = { … }</code> instead.' },
      { h2: 'The form as an include' },
      {
        code: `
<form action="{{ site.formEndpoint }}" method="POST">
  <label>Your email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="guide">
  <input type="hidden" name="_next" value="{{ site.url }}/thanks/">
  <button>Send</button>
</form>`,
        lang: 'html',
        filename: '_includes/contact-form.html',
        highlight: [1],
      },
      { p: 'Use it from any template or Markdown page. Eleventy runs Markdown through Liquid first by default and lets HTML through, and the include is plain HTML, so it works the same from Liquid and Nunjucks:' },
      { code: `---\ntitle: Contact\nlayout: base.njk\n---\n\nSay hello.\n\n{% include "contact-form.html" %}`, lang: 'markdown', filename: 'contact.md', highlight: [8] },
      { p: 'Using Liquid or WebC instead? The form is plain HTML, so the same markup works in any template language; only the include syntax changes.' },
      { h2: 'Confirm and test' },
      { steps: [confirmStep, 'Run <code>npx @11ty/eleventy --serve</code> and send a test from localhost. Local posts are always allowed, so you can try it before you deploy.', 'Create a <code>thanks.md</code> page for the <code>_next</code> redirect, or remove that line to use sendm8’s own thank-you page.'] },
      { h2: 'An inline success message' },
      { p: 'To stay on the page after sending, add the helper script and <code>data-sendm8</code>. No build step and no bundler config: it’s a single script tag.' },
      { code: `<script src="${HELPER}" defer></script>\n<form action="{{ site.formEndpoint }}" method="POST"\n      data-sendm8 data-sendm8-success="Thanks! Speak soon.">`, lang: 'html', filename: '_includes/contact-form.html', highlight: [1, 3] },
      { h2: 'Taking file uploads' },
      { p: uploadsPara },
      { h2: 'Spam and limits' },
      { p: `Submissions are rate-limited, scored for spam and checked by a small AI model. Anything flagged goes to a spam folder, not your inbox, and nothing is ever dropped without a trace.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Do I need Netlify Forms or a serverless function for an Eleventy form?', a: 'No. The form posts straight to sendm8, so it works on any host without a function, a build plugin or host-specific form handling.' },
      { q: 'Can I use it with Eleventy’s WebC or Liquid templates?', a: 'Yes. The form is plain HTML, so only the include syntax differs between template languages.' },
      { q: 'How do I keep my email address out of the HTML?', a: 'Sign in, create a form in the dashboard and use its id in formEndpoint. The address then stays in your account rather than in the page.' },
    ],
    related: { docs: ['basic-form', 'ajax-helper', 'redirects', 'spam'], vs: ['formspree', 'getform'] },
  },
  {
    slug: 'nextjs-static-export-contact-form',
    kind: 'platform',
    name: 'Next.js static export',
    h1: 'Contact form for a Next.js static export',
    title: 'Contact form for a Next.js static export',
    description: 'With output: "export", Next.js has no API routes or Server Actions. Add a contact form that posts to sendm8 instead: plain HTML or a client component.',
    intro: 'Set output: "export" and Next.js builds plain files, which means no API routes and no Server Actions to handle a form. Post the form to sendm8 instead. It works as a plain HTML form, or as a client component that shows its own success message.',
    blocks: [
      { h2: 'The simplest version: a plain form' },
      { p: 'This needs no client JavaScript and works in a Server Component. Change <code>you@example.com</code> to your address.' },
      {
        code: `
export default function ContactPage() {
  return (
    <form action="${EMAIL}" method="POST">
      <label>Your email <input name="email" type="email" required /></label>
      <label>Message <textarea name="message" required /></label>
      <input type="text" name="_gotcha" style={{ display: "none" }} tabIndex={-1} autoComplete="off" />
      <input type="hidden" name="_via" value="guide" />
      <input type="hidden" name="_next" value="https://yoursite.com/thanks" />
      <button>Send</button>
    </form>
  );
}`,
        lang: 'tsx',
        filename: 'app/contact/page.tsx',
        highlight: [3],
      },
      { p: 'Because <code>action</code> is a URL string rather than a function, React leaves it as a normal HTML post, which is exactly what a static export needs.' },
      { h2: 'Staying on the page: a client component' },
      { p: 'For a success message without a page change, send the form with <code>fetch</code> and ask for JSON.' },
      {
        code: `
"use client";
import { useState } from "react";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const res = await fetch("${EMAIL}", {
      method: "POST",
      body: new FormData(event.currentTarget),
      headers: { Accept: "application/json" },
    });
    const result = await res.json();
    if (result.ok) setStatus("sent");
    else { setError(result.error.message); setStatus("idle"); }
  }

  if (status === "sent") return <p>Thanks! It’s on its way.</p>;
  return (
    <form onSubmit={onSubmit}>
      <input name="email" type="email" required />
      <textarea name="message" required />
      {error && <p role="alert">{error}</p>}
      <button disabled={status === "sending"}>Send</button>
    </form>
  );
}`,
        lang: 'tsx',
        filename: 'app/contact/ContactForm.tsx',
        highlight: [11, 14],
      },
      { p: 'Prefer a hook? <code>@sendm8/react</code> gives you <code>useForm</code> and <code>ValidationError</code> with the same API as <code>@formspree/react</code>.' },
      { h2: 'Confirm your address' },
      { steps: [confirmStep, 'Test with <code>next dev</code> before exporting: posts from localhost are always allowed.', 'After <code>next build</code>, the form in <code>out/</code> works on any static host: GitHub Pages, Cloudflare Pages, S3 or your own server.'] },
      { h2: 'Taking file uploads' },
      { p: `${uploadsPara} With the client component, <code>new FormData(event.currentTarget)</code> already includes the files; don’t set a <code>Content-Type</code> header yourself, or the browser can’t add the multipart boundary.` },
      { h2: 'Spam and limits' },
      { p: `Every submission is rate-limited, scored and AI-checked. Flagged messages go to a spam folder you can review. For a form that posts with fetch, you can add Cloudflare Turnstile yourself; the <a href="/docs/spam/">spam docs</a> show how.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Can I use API routes or Server Actions with output: "export"?', a: 'No. A static export has no server at runtime, so API routes and Server Actions aren’t available. Posting the form to a form backend such as sendm8 replaces them.' },
      { q: 'Does this work with the Pages Router too?', a: 'Yes. Put the same form or client component in a page under pages/. Nothing here depends on the App Router.' },
      { q: 'Is there a React hook?', a: 'Yes, @sendm8/react has useForm and ValidationError with the same API as @formspree/react, so existing Formspree React code mostly needs only the form id changed.' },
    ],
    related: { docs: ['basic-form', 'ajax', 'spam', 'formspree'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'lovable-contact-form',
    kind: 'platform',
    name: 'Lovable',
    h1: 'Add a working contact form to a Lovable app',
    title: 'Lovable contact form that actually sends',
    description: 'One prompt makes a Lovable contact form post to sendm8 and email you. No table, edge function, sender domain or API key, and it works outside Lovable too.',
    intro: 'Ask Lovable for a contact form today and it saves each message to a database table, with email only once you’ve verified a sender domain on a paid plan. If you’d rather have messages emailed to you straight away, with nothing to set up, one prompt points the form at sendm8 instead.',
    blocks: [
      { h2: 'What Lovable builds' },
      { p: 'New Lovable apps (since 13 May 2026) use TanStack Start, which renders pages on the server. Older apps use React and Vite. Both are TypeScript and React, and the form code below works the same in either.' },
      { p: 'Since 3 November 2026, Lovable saves form submissions to a table in your app’s backend, read under More → Database. Its docs say you can name another destination instead, which is what the prompt below does.' },
      { h2: 'When sendm8 is the better fit' },
      { p: 'Lovable’s table is fine if you’re happy reading messages in Lovable and pay for a plan with email. sendm8 fits better if you want email with no sender domain or paid plan, want messages in Discord, Slack, Telegram or a webhook, might host the code elsewhere later, or would rather not look after a table.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address, then paste this into the Lovable chat. If you already have a form in the dashboard, use its URL instead, such as <code>https://sendm8.com/f/k3x9q2m7ab</code>.' },
      { code: builderPrompt('Don’t save submissions to a table, and don’t add a server function, Edge Function, Resend or any secret for this. The form posts straight from the browser.', 'guide-lovable'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { p: 'The last but one line stops Lovable creating its default table. sendm8 needs no key, and a service without credentials needs no connector or setup.' },
      { h2: 'What the code should look like' },
      { p: 'Lovable usually puts the form in <code>src/components</code> and styles it with its own UI components. Under the styling, it should come down to this:' },
      { code: builderForm(false), lang: 'tsx', filename: 'src/components/ContactForm.tsx', highlight: builderHighlight(false) },
      { p: builderCheck },
      { h2: 'Confirm your address, then publish' },
      { steps: [`Send a test message from the preview. ${confirmStep}`, 'Publish. The form works unchanged on your <code>lovable.app</code> address or a custom domain.', 'Reply to any notification and you’re answering the visitor, because their <code>email</code> field becomes the Reply-To.'] },
      { h2: 'Preview, published site and allowed domains' },
      { p: previewFrame },
      { p: allowedDomainsPara('the preview, the <code>lovable.app</code> address and any custom domain') },
      { p: cspPara },
      { note: 'The endpoint can only deliver to the address that confirmed it, so it doesn’t belong in Secrets. To keep your address out of the source, sign in and use a dashboard form id.', title: 'Not a secret', kind: 'info' },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Do I need Lovable’s backend, Supabase or Resend for a contact form?', a: 'No. The form posts straight from the visitor’s browser to sendm8, which stores the message and emails you. Lovable’s own table works too, but its email notifications need a verified sender domain on a paid plan.' },
      { q: 'Why does the form work on my published site but not in the preview?', a: 'Usually because it does a plain HTML post, and sendm8’s thank-you page can’t load inside the editor’s preview frame. Sending with fetch and Accept: application/json, as the prompt asks, works in both.' },
      { q: 'Can I use @sendm8/react instead?', a: 'Yes. Ask Lovable to install @sendm8/react and use its useForm hook with your address or form id. It has the same API as @formspree/react.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'bolt-contact-form',
    kind: 'platform',
    name: 'Bolt',
    h1: 'Make a Bolt contact form actually send',
    title: 'Bolt.new contact form that sends, no backend',
    description: 'Bolt’s contact forms often just show a success message. One prompt makes yours post to sendm8 and email you, with no server function, database or secret.',
    intro: 'Bolt is quick to build a good-looking contact form, but the submit handler is often a placeholder: it shows a success message and sends nothing. Give Bolt the prompt below and the form posts to sendm8 instead, so every message reaches your inbox.',
    blocks: [
      { h2: 'What Bolt builds' },
      { p: 'Unless you ask for something else, Bolt builds websites with React, Vite and Tailwind CSS. The preview runs in your browser on StackBlitz WebContainers, and publishing puts the site on a free <code>.bolt.host</code> address, or on Netlify if you connect it. The fix below is the same wherever it’s hosted.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into the Bolt chat. With a form from the dashboard, use its URL instead.' },
      { code: builderPrompt('Don’t add a database table, server function, Resend or any secret for this. The form posts straight from the browser.', 'guide-bolt'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { p: 'Look for a fake handler before and after: a <code>setTimeout</code> that pretends to send, or a <code>console.log</code> of the values. The prompt asks Bolt to replace it, but it’s worth checking it’s gone.' },
      { h2: 'What the code should look like' },
      { p: 'Bolt keeps components in <code>src/components</code>. Without the Tailwind classes, the form should look like this:' },
      { code: builderForm(false), lang: 'tsx', filename: 'src/components/ContactForm.tsx', highlight: builderHighlight(false) },
      { p: builderCheck },
      { h2: 'Confirm your address, then publish' },
      { steps: [`Send yourself a test from the preview. ${confirmStep}`, 'Publish. The form works on the <code>.bolt.host</code> address, on Netlify and on a custom domain without any change.', 'Notifications come from <code>notify@sendm8.com</code>. Hit reply and you’re writing to the visitor.'] },
      { h2: 'Preview, published site and allowed domains' },
      { p: previewFrame },
      { p: allowedDomainsPara('the preview, the <code>.bolt.host</code> address, Netlify and any custom domain') },
      { p: cspPara },
      { h2: 'Should the endpoint go in .env?' },
      { p: 'It can, but it doesn’t have to. Bolt’s docs point out that anything your browser code reads from <code>.env</code> ends up in the published site, which is fine here because the endpoint isn’t a secret. If you’d like it in one place, ask for <code>VITE_CONTACT_ENDPOINT</code> in <code>.env</code> and <code>import.meta.env.VITE_CONTACT_ENDPOINT</code> in the component. Don’t put it in Bolt’s Secrets: those only reach server functions, and this form has none.' },
      { h2: 'Spam and limits' },
      { p: `The honeypot, rate limits (${limits.ratePerIpPerMinute} a minute per visitor), spam scoring and an AI check run on every submission. Flagged messages go to a spam folder instead of your inbox.` },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Why does my Bolt contact form say “sent” when nothing arrives?', a: 'The generated submit handler is often a placeholder that shows a success state without sending anything. Replace it with a fetch to a form backend such as sendm8, using the prompt on this page.' },
      { q: 'Do I need Bolt Cloud or Supabase for a contact form?', a: 'No. Those are for your app’s own data. The form posts from the visitor’s browser to sendm8, which stores the message and emails you.' },
      { q: 'Does it work if I publish to Netlify instead of Bolt hosting?', a: 'Yes. Nothing runs on the host, so the same form works on .bolt.host, Netlify or anywhere else you deploy the build.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'v0-contact-form',
    kind: 'platform',
    name: 'v0',
    h1: 'Add a working contact form to a v0 app',
    title: 'v0 contact form without Server Actions',
    description: 'v0 tends to wire contact forms to a Server Action and Resend. One prompt makes yours post to sendm8 from a client component instead: no API key, no env vars.',
    intro: 'v0 builds a tidy contact form, then either leaves it wired to nothing or reaches for a Server Action, Resend and an API key. For a contact form you can skip all three. Give v0 the prompt below and the form posts straight to sendm8, which emails each message to you.',
    blocks: [
      { h2: 'What v0 builds' },
      { p: 'v0 writes Next.js apps in React and TypeScript, styled with Tailwind CSS and shadcn/ui. The preview runs on a Vercel Sandbox, and publishing deploys to Vercel with a <code>vercel.app</code> address or your own domain. A client component that calls <code>fetch</code> works the same in all of them.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into the v0 chat. If you’ve made a form in the dashboard, use its URL instead.' },
      { code: builderPrompt('Make it a client component ("use client"). Don’t add a Server Action, API route, Resend or environment variable for this.', 'guide-v0'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { h2: 'What the code should look like' },
      { p: 'v0 usually builds the form from shadcn/ui’s <code>Input</code>, <code>Textarea</code> and <code>Button</code>. Under those, it should come down to this:' },
      { code: builderForm(true), lang: 'tsx', filename: 'components/contact-form.tsx', highlight: builderHighlight(true) },
      { p: builderCheck },
      { p: 'Rather keep it a Server Component with no JavaScript? A plain <code>&lt;form action="…" method="POST"&gt;</code> works on the published site, as in the <a href="/guides/nextjs-static-export-contact-form/">Next.js guide</a>. It won’t show sendm8’s thank-you page inside the v0 preview, though (see below).' },
      { h2: 'Confirm your address, then publish' },
      { steps: [`Send a test message from the preview. ${confirmStep}`, 'Publish. The form works on the <code>vercel.app</code> address and any custom domain with no change.', 'Each message arrives with the visitor’s address as Reply-To, so replying goes straight to them.'] },
      { h2: 'Preview, published site and allowed domains' },
      { p: previewFrame },
      { p: allowedDomainsPara('the preview, the <code>vercel.app</code> address and any custom domain') },
      { p: cspPara },
      { h2: 'Environment variables' },
      { p: 'None are needed: the endpoint isn’t a secret. If you’d like it in config anyway, it has to be <code>NEXT_PUBLIC_CONTACT_ENDPOINT</code>, because only <code>NEXT_PUBLIC_</code> variables reach client components. v0 scopes variables to Development, Preview and Production, and its preview only sees Development ones, so add it to all three or the preview form posts to <code>undefined</code>.' },
      { h2: 'Spam and limits' },
      { p: 'The honeypot catches simple bots. Every submission is also rate-limited, scored for spam and checked by a small AI model, and anything flagged waits in a spam folder rather than your inbox.' },
      { p: limitsPara },
    ],
    faq: [
      { q: 'Do I need a Server Action and Resend for a v0 contact form?', a: 'No. They’re one way to send email from Next.js, but they need an API key, a verified domain and code to maintain. Posting the form to sendm8 from the browser replaces all of it.' },
      { q: 'My v0 form uses react-hook-form and zod. Do I have to remove them?', a: 'No. Keep the validation and, in the submit handler, POST the values to sendm8 as JSON with Content-Type and Accept set to application/json. Include an empty _gotcha field.' },
      { q: 'Will this still work if I export the code or sync it to GitHub?', a: 'Yes. It’s ordinary Next.js code with no v0-specific parts, so it works wherever the app is deployed.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'formspree'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'muse-contact-form',
    kind: 'platform',
    name: 'Muse',
    h1: 'Add a contact form that emails you to a Muse page',
    title: 'Muse contact form that emails you',
    description: 'Ask Meta’s Muse for a page with a contact form and have the messages emailed to you. One prompt, no account or API key, on any host you move the page to.',
    intro: 'Muse, Meta’s AI agent, can write you a page with a contact form on it. A form also needs somewhere to send what people type, and that’s the part a page can’t do alone. One prompt points it at sendm8, which emails you each message.',
    blocks: [
      { h2: 'Why not let Muse send the email?' },
      { p: 'Muse can send email from an account you connect, and it asks you before it does. That suits your own messages. A contact form is different: it’s used by strangers, at any hour, when you aren’t in the chat. The page has to send the message itself, and it can’t do that safely with your email login inside it. With sendm8 the page only needs a web address, which isn’t a secret.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address, then paste this into Muse. If the page already has a form, it keeps your design and only changes where the form goes.' },
      { code: builderPrompt('Don’t use my connected email account, a server or any secret for this. The form posts straight from the visitor’s browser.', 'guide-muse'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { h2: 'What the code should look like' },
      { p: 'If Muse wrote the page in plain HTML and JavaScript, the part that sends the form should come down to this:' },
      { code: fetchHandler, lang: 'js', filename: 'contact.js', highlight: [6] },
      { p: builderCheck },
      { h2: 'Test it and confirm your address' },
      { steps: [
        'Fill the form in yourself, or ask Muse to send one test message. Muse checks actions that reach outside its own computer, so it may ask you to approve the request first.',
        confirmStep,
        'Click the link yourself, even if Muse can read your inbox. It’s how you agree to receive the messages.',
      ] },
      { h2: 'Moving the page to your own site' },
      { p: 'People use sendm8 on pages opened inside Muse and on Muse-made pages running on their own domains. The form is the same in both, so nothing needs changing when you move it. If you’re choosing a free host, there are guides for <a href="/guides/github-pages-contact-form/">GitHub Pages</a>, <a href="/guides/surge-contact-form/">surge.sh</a> and <a href="/guides/firebase-hosting-contact-form/">Firebase Hosting</a>.' },
      { p: 'After you move it, send one more test from the public address. That’s the version your visitors will use.' },
      { p: cspPara },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Does Muse email me when someone fills in a form on my page?', a: 'Not by itself, as far as Meta’s own pages say. Point the form at a form backend such as sendm8 and each message is emailed to you, whether or not Muse is open.' },
      { q: 'I sent a test and nothing arrived. What’s wrong?', a: 'Usually the confirmation email is still waiting. Look for “Confirm form submissions” from sendm8, in spam too, and click the button. Messages sent before that are kept and arrive once you confirm.' },
      { q: 'Do I need a sendm8 account?', a: 'No. The form posts to your email address and you confirm it once. Signing in with the same address later is optional and adds a dashboard.' },
    ],
    related: { docs: ['zero-signup', 'ajax', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'grok-contact-form',
    kind: 'platform',
    name: 'Grok',
    h1: 'Add a contact form that emails you to a Grok app',
    title: 'Grok contact form that emails you',
    description: 'Grok can build and publish an app with a database, but a contact form still has to reach you. One prompt has sendm8 email you each message, with no API key.',
    intro: 'Grok Build and Grok Bot can build an app and publish it to a public link, with a database if it needs one. A database keeps the messages, but you have to go and look. One prompt has the form email you as well, or instead.',
    blocks: [
      { h2: 'Which to use' },
      { p: 'Keep Grok’s database if the app needs the entries, for a dashboard or a list of bookings. Use sendm8 when you want to hear about a message as it arrives and answer it by hitting reply. You can do both from one form.' },
      { p: 'The usual way to send email from an app is a provider such as Resend, which needs an account, a verified domain and an API key kept in the app’s secrets. sendm8 has no key, so there’s nothing to store. That also avoids a common snag: Grok Build stops a publish when it finds a key written in the app’s files.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into the chat where Grok is building the app.' },
      { code: builderPrompt('Post straight from the visitor’s browser, not through a server route. Don’t add an email service or any secret for this. If the app already saves entries to its database, keep that too.', 'guide-grok'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { h2: 'What the code should look like' },
      { p: 'If Grok used React or Next.js, look for a component like this under the styling. The first line only matters in Next.js.' },
      { code: builderForm(true), lang: 'tsx', filename: 'ContactForm.tsx', highlight: builderHighlight(true) },
      { p: builderCheck },
      { note: 'Grok often sends forms through a route such as <code>/api/contact</code>. Ask it to post from the browser instead. sendm8 limits and checks messages partly by where they come from, and a server route makes all your visitors look like one busy sender.', title: 'Check it isn’t using a server route', kind: 'warn' },
      { h2: 'Confirm your address, then publish' },
      { steps: [
        `Send a test message from the preview. ${confirmStep}`,
        'Publish, and make sure the app is public. A private or team app asks visitors to sign in to Grok before they can see your form.',
        'Send one more message from the public link, in a private browser window, to see what a visitor sees.',
      ] },
      { p: allowedDomainsPara('the preview, the published link and any custom domain') },
      { p: cspPara },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Can a Grok app email me when someone fills in a form?', a: 'Grok’s docs cover hosting, a database, sign-in and secrets, but not email. To get each message by email, connect an email provider with an API key, or post the form to a form backend such as sendm8, which needs no key.' },
      { q: 'Will Grok’s security check block the form?', a: 'It shouldn’t. Grok Build looks for API keys and credential files, and a sendm8 address is neither. It can only deliver to the inbox that confirmed it.' },
      { q: 'Does it still work if I export the code?', a: 'Yes. The form talks to sendm8 from the visitor’s browser, so it works the same wherever you host the code or whichever domain you use.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'freebuff-contact-form',
    kind: 'platform',
    name: 'Freebuff',
    h1: 'Add a contact form that emails you to a Freebuff site',
    title: 'Freebuff contact form that emails you',
    description: 'Freebuff builds and publishes a site for free. One prompt makes its contact form email you through sendm8, also free, with no account, database or API key.',
    intro: 'Freebuff builds a site from a chat and publishes it for free, but a contact form that looks finished may not send anything yet. One prompt connects it to sendm8, which is also free, and each message is emailed to you.',
    blocks: [
      { h2: 'Do you need a database for this?' },
      { p: 'Not for a contact form. Freebuff can add one if you ask, and you read its tables under Sites, then your site, then Database. That’s useful for orders or accounts. If you only want to know that somebody wrote to you, email is simpler, and a reply goes straight to them.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into the chat for your site.' },
      { code: builderPrompt('Don’t add a database table, server route, email service or secret for this. The form posts straight from the browser.', 'guide-freebuff'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { p: 'Building with the Freebuff command-line tool instead? The same prompt works there, on any project with a form.' },
      { h2: 'What the code should look like' },
      { p: 'Freebuff may write a React component or plain JavaScript. Either way, the part that sends the form should do this:' },
      { code: fetchHandler, lang: 'js', filename: 'contact.js', highlight: [6] },
      { p: builderCheck },
      { h2: 'Test the preview, then publish' },
      { steps: [
        `Publish to the preview link and send yourself a message from it. ${confirmStep}`,
        'Publish to production. You don’t need to confirm again, because the form still posts to the same address.',
        'If you connect your own domain later, leave the form as it is.',
      ] },
      { p: allowedDomainsPara('the preview link, the published address (<code>freebuff.page</code> or <code>freebuff.site</code>) and your own domain') },
      { h2: 'If the browser blocks it' },
      { p: 'Some Freebuff sites set a Content-Security-Policy, a list of the addresses a page may contact. If the form fails and the browser console mentions it, ask Freebuff to add <code>https://sendm8.com</code> to <code>connect-src</code>.' },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Does Freebuff email me when someone fills in my form?', a: 'Its docs describe a database, sign-in and file storage, but no form emails. Point the form at a form backend such as sendm8 to get each message in your inbox.' },
      { q: 'Is it really free on both sides?', a: 'Freebuff is paid for by ads and has optional paid plans. sendm8 is free and open source, with no paid plan. Its monthly limits are on the pricing page.' },
      { q: 'Can I see the messages somewhere other than email?', a: 'Yes. Sign in to sendm8 with the same address and the form moves into your account, with an inbox, CSV export, and delivery to Discord, Slack, Telegram or a webhook.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'deed-page-contact-form',
    kind: 'platform',
    name: 'deed.page',
    h1: 'A contact form on a free deed.page site',
    title: 'Contact form for a deed.page site',
    description: 'deed.page’s own forms come with its Hobby and Pro plans. On a free site, have your agent point the form at sendm8 and messages are emailed to you.',
    intro: 'deed.page publishes a site in one request, usually by an AI agent, and its own form handling comes with the Hobby and Pro plans. On the free plan, a form posting to deed.page gets “not accepting submissions”. If you’re staying on Free, or want messages somewhere other than deed.page, point the form at sendm8 instead.',
    blocks: [
      { h2: 'Which to use' },
      { p: 'If you’re on Hobby or Pro already, deed.page’s own forms are built in and work well: use those. sendm8 is for free sites, and for anyone who wants messages in Discord, Slack, Telegram or a webhook, or in one inbox across sites hosted in different places.' },
      { h2: 'Tell your agent' },
      { p: 'Change <code>you@example.com</code> to your own address and give this to the agent that builds or publishes your deed.page site.' },
      { code: staticPrompt('Don’t add password, card or ID fields, or file uploads: deed.page rejects pages with password fields that post to another site.', 'guide-deed'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { p: 'The form should come out like this. Anything extra, such as a phone field or a dropdown, works the same way: give it a <code>name</code>.' },
      { code: htmlForm('', 'guide-deed'), lang: 'html', filename: 'index.html', highlight: [1] },
      { note: 'deed.page checks every page it publishes, and turns down a password field in a form that posts to another site. A contact form never needs one, so keep it to name, email and message.', title: 'No password fields', kind: 'warn' },
      { h2: 'Confirm your address' },
      { steps: [confirmStep, 'After that, each message arrives from <code>notify@sendm8.com</code>. Hit reply and you’re answering the visitor.'] },
      { p: 'deed.page sends no Content-Security-Policy of its own, so nothing blocks the post. If your page sets one in a <code>&lt;meta&gt;</code> tag, add <code>https://sendm8.com</code> to <code>form-action</code>.' },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Why does my deed.page form say it isn’t accepting submissions?', a: 'deed.page’s built-in forms come with its Hobby and Pro plans, so on the free plan a form posting to deed.page is turned away. Upgrade, or point the form’s action at a form backend such as sendm8.' },
      { q: 'Can my agent add the form when it publishes the site?', a: 'Yes. The form is plain HTML in the page, so the agent includes it in the HTML it publishes. Nothing needs to be set up on deed.page.' },
      { q: 'Do I need a sendm8 account?', a: 'No. The form posts to your email address, and the first message asks you to confirm it once. Signing in later is optional and adds a dashboard.' },
    ],
    related: { docs: ['basic-form', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'workbuddy-contact-form',
    kind: 'platform',
    name: 'WorkBuddy',
    h1: 'Get a WorkBuddy app’s form emailed to you',
    title: 'WorkBuddy contact form that emails you',
    description: 'A WorkBuddy app can save form entries to its cloud database. One prompt also emails each message to you with sendm8, with no key or server code.',
    intro: 'WorkBuddy can build a whole app from a chat, and its cloud apps can save form entries to their own database. If you’d rather have each message in your inbox, or on a page WorkBuddy doesn’t host, one prompt sends the form to sendm8, which emails it to you.',
    blocks: [
      { h2: 'Why email as well' },
      { p: 'Entries saved in an app’s database are read in the app. Email reaches you wherever you are, a reply goes straight to the visitor, and the messages are yours even if the app is unpublished or paused later. You can do both: ask WorkBuddy to keep saving entries and also post them to sendm8.' },
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into WorkBuddy. You can write the request around it in Chinese; keep the code lines as they are.' },
      { code: builderPrompt('Don’t add a server function, email service or any secret for this. The form posts straight from the browser. If the app already saves entries to its database, keep that too.', 'guide-workbuddy'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { h2: 'What the code should look like' },
      { p: 'WorkBuddy may write plain HTML and JavaScript or a React component. Either way, the submit handler should come down to this:' },
      { code: fetchHandler, lang: 'js', filename: 'contact.js', highlight: [6] },
      { p: builderCheck },
      { h2: 'Confirm your address, then publish' },
      { steps: [`Send a test message from the preview. ${confirmStep}`, 'Publish. The form works unchanged on the <code>app.workbuddy.host</code> address, or wherever else you deploy the page.'] },
      { p: cspPara },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Does a WorkBuddy app email me when someone fills in a form?', a: 'WorkBuddy cloud apps can save entries to the app’s database. To get each one by email, post the form to a form backend such as sendm8 as well, using the prompt on this page.' },
      { q: 'Does it work with the Chinese edition of WorkBuddy?', a: 'Yes. The form posts from the visitor’s browser to sendm8, so it works the same whichever edition built the app. Make sure your email provider doesn’t filter mail from notify@sendm8.com.' },
      { q: 'Is the endpoint a secret?', a: 'No. It can only deliver to the address that confirmed it, so it can sit in the page source safely.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'replit-contact-form',
    kind: 'platform',
    name: 'Replit',
    h1: 'A Replit contact form that emails you, no database',
    title: 'Replit contact form without a database',
    description: 'Replit Agent tends to add a database and an email integration for a contact form. One prompt makes the form post to sendm8 instead and email you.',
    intro: 'Ask Replit Agent for a contact form and it usually builds a server route, a database table and, if you ask for email, an email integration with an API key. For a contact form you can skip all of it: the prompt below makes the form post straight to sendm8, which emails each message to you.',
    blocks: [
      { h2: 'The prompt' },
      { p: 'Change <code>you@example.com</code> to your own address and paste this into the Agent chat.' },
      { code: builderPrompt('Don’t add a database table, server route, email integration or any secret for this. The form posts straight from the browser.', 'guide-replit'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { p: 'Agent reads <code>replit.md</code> at the start of every session. Add a line there, such as “The contact form posts to sendm8 from the browser; don’t add a backend for it”, and later changes won’t swap it for a database.' },
      { h2: 'What the code should look like' },
      { p: 'Under whatever styling Agent picks, the React component should come down to this:' },
      { code: builderForm(false), lang: 'tsx', filename: 'src/components/ContactForm.tsx', highlight: builderHighlight(false) },
      { p: builderCheck },
      { h2: 'Test in the preview, then publish' },
      { steps: [`Send a test message from the Preview pane. ${confirmStep}`, 'Publish. The form works the same on the <code>replit.app</code> address and on a custom domain.', 'The <code>replit.dev</code> address you see while building is private and changes between sessions, so share the published address, not that one.'] },
      { p: 'The Preview pane shows your app inside a frame, which is why the prompt sends with <code>fetch</code>: a plain HTML post would try to load sendm8’s thank-you page in there instead.' },
      { p: 'If your deployment sets a Content-Security-Policy (static deployments can, in <code>.replit</code>), allow <code>https://sendm8.com</code> in <code>connect-src</code>.' },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Do I need a database for a Replit contact form?', a: 'No. If all you want is the message in your inbox, the form can post from the browser to sendm8, which stores it and emails you. A database only helps if your app needs to use the messages itself.' },
      { q: 'Will it work on a static deployment?', a: 'Yes. Nothing runs on Replit for the form, so it works on static, autoscale and reserved deployments alike.' },
      { q: 'Can Agent use @sendm8/react instead?', a: 'Yes. Ask it to install @sendm8/react and use the useForm hook with your address or form id. It has the same API as @formspree/react.' },
    ],
    related: { docs: ['ajax', 'zero-signup', 'spam', 'fields'], vs: ['formspree', 'web3forms'] },
  },
  {
    slug: 'surge-contact-form',
    kind: 'platform',
    name: 'surge.sh',
    h1: 'Add a contact form to a surge.sh site',
    title: 'Contact form for surge.sh, free and no backend',
    description: 'surge.sh serves static files only, so a form needs somewhere to post. Point it at sendm8 and every message is emailed to you, with no server or signup.',
    intro: 'surge.sh publishes a folder of static files from the command line, and nothing on it can receive a form: a post to your own site just gets a 404. Point the form at sendm8 and each submission is emailed to you instead.',
    blocks: [
      { h2: 'The form' },
      { p: 'Put this in any page of the folder you publish and change <code>you@example.com</code> to your own address.' },
      { code: htmlForm('', 'guide-surge'), lang: 'html', filename: 'contact.html', highlight: [1] },
      { p: 'Then publish as usual with <code>surge</code> (or <code>npx surge</code>), open the page and send yourself a test.' },
      { h2: 'If an agent publishes for you' },
      { p: 'Agents that use surge’s deploy skill can add the form in the same pass. Give yours this:' },
      { code: staticPrompt('Publish with surge as usual. Nothing needs to change on surge itself.', 'guide-surge'), lang: 'text', filename: 'prompt.txt', highlight: [4] },
      { h2: 'Confirm your address' },
      { steps: [confirmStep, 'Messages come from <code>notify@sendm8.com</code>, with the visitor’s address as Reply-To.'] },
      { note: 'surge’s own docs say a new account’s <code>surge.sh</code> sites stop serving after 90 minutes until you verify the account’s email (<code>surge verify</code>). If your fresh site and its form vanish, that’s why.', title: 'New surge account?', kind: 'warn' },
      { h2: 'Your own thank-you page' },
      { p: 'Add a hidden <code>_next</code> field with the full address of a page on the same site, such as <code>https://my-site.surge.sh/thanks.html</code>, and visitors land there after sending.' },
      { h2: 'Staying on the page' },
      { p: 'To show a thank-you message without leaving the page, add sendm8’s helper script and a <code>data-sendm8</code> attribute to the form. It sends in the background and swaps in your message; with JavaScript off, the form still posts normally.' },
      { code: `<script src="${HELPER}" defer></script>\n<form action="${EMAIL}" method="POST"\n      data-sendm8 data-sendm8-success="Thanks! I’ll get back to you soon.">`, lang: 'html', filename: 'contact.html', highlight: [1, 3] },
      { h2: 'File uploads' },
      { p: uploadsPara },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Does surge.sh support forms?', a: 'No. surge.sh serves static files only, and a form posted to your own surge address gets a 404. Point the form at a form backend such as sendm8.' },
      { q: 'Does it work with a custom domain on surge?', a: 'Yes. The form posts to sendm8 from whatever domain the page is on, so nothing changes when you add one.' },
      { q: 'Is it free?', a: `Yes. surge’s free plan hosts the page and sendm8 receives up to ${unclaimed} submissions a month for an email endpoint, with no account.` },
    ],
    related: { docs: ['basic-form', 'zero-signup', 'redirects', 'spam'], vs: ['formspree', 'formsubmit'] },
  },
  {
    slug: 'firebase-hosting-contact-form',
    kind: 'platform',
    name: 'Firebase Hosting',
    h1: 'Add a contact form to Firebase Hosting, no Cloud Functions',
    title: 'Firebase Hosting contact form, no Functions',
    description: 'Firebase Hosting serves static files, and a Cloud Function needs the Blaze plan. Post the form to sendm8 instead and every message is emailed to you, free.',
    intro: 'Firebase Hosting serves your files but doesn’t receive forms, and the usual answer, a Cloud Function that sends email, needs the pay-as-you-go Blaze plan and an email provider. For a contact form, post it to sendm8 instead: it stays on the free Spark plan and messages arrive by email.',
    blocks: [
      { h2: 'The form' },
      { p: 'Add this to a page in your <code>public</code> folder (or wherever <code>firebase.json</code> points) and change <code>you@example.com</code> to your own address.' },
      { code: htmlForm('', 'guide-firebase'), lang: 'html', filename: 'public/contact.html', highlight: [1] },
      { p: 'Deploy with <code>firebase deploy --only hosting</code>, open the page on your <code>web.app</code> address and send yourself a test.' },
      { note: 'Firebase Hosting answers a post to your own site with the page itself and a <code>200</code>, so a form with the wrong <code>action</code> looks as if it sent and goes nowhere. Check the action is your sendm8 address.', title: 'A wrong action fails quietly', kind: 'warn' },
      { h2: 'Confirm your address' },
      { steps: [confirmStep, 'Each message arrives from <code>notify@sendm8.com</code>. Replying goes straight to the visitor.'] },
      { h2: 'Content-Security-Policy in firebase.json' },
      { p: 'Firebase sends no CSP unless you add one under <code>headers</code> in <code>firebase.json</code>. If yours has <code>form-action</code> or <code>connect-src</code>, add sendm8 to both, or the browser blocks the post:' },
      { code: `
"headers": [{
  "source": "**",
  "headers": [{
    "key": "Content-Security-Policy",
    "value": "default-src 'self'; form-action 'self' https://sendm8.com; connect-src 'self' https://sendm8.com"
  }]
}]`, lang: 'json', filename: 'firebase.json', highlight: [5] },
      { h2: 'React, Angular or Vue apps' },
      { p: 'If the site is a single-page app, post with <code>fetch</code> so the visitor stays on the page. The <a href="/docs/ajax/">fetch docs</a> have the code, and the <a href="/guides/nextjs-static-export-contact-form/">Next.js guide</a> has a full component.' },
      { h2: 'Spam and limits' },
      { p: `The <code>_gotcha</code> honeypot, rate limits, spam scoring and an AI check run on every submission. ${limitsPara}` },
    ],
    faq: [
      { q: 'Can Firebase Hosting handle form submissions?', a: 'Not by itself: it serves static files. You can add a Cloud Function on the Blaze plan, or post the form to a form backend such as sendm8, which works on the free Spark plan.' },
      { q: 'Do I need Firestore to store contact messages?', a: 'No. sendm8 stores each message and emails it to you. Sign in with the same address for a dashboard with search and CSV export.' },
      { q: 'Does it work on a custom domain?', a: 'Yes. The form posts to sendm8 from any domain, including web.app, firebaseapp.com and your own.' },
    ],
    related: { docs: ['basic-form', 'ajax', 'zero-signup', 'spam'], vs: ['formspree', 'formsubmit'] },
  },
];
