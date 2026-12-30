<a href="https://sendm8.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png">
    <img src=".github/assets/banner-light.png" alt="sendm8. Your form's got mail.">
  </picture>
</a>

<p align="center">
  <b>Form to email in one line of HTML.</b><br>
  Point any HTML form at sendm8 and submissions land in your inbox, Discord, Slack, Telegram or your own webhook.<br>
  Or point a waitlist at it, and it keeps the sign-ups for you to export.<br>
  Open source, and yours to self-host.
</p>

<p align="center">
  <a href="https://sendm8.com"><b>sendm8.com</b></a>
  &nbsp;·&nbsp;
  <a href="https://sendm8.com/docs">Docs</a>
  &nbsp;·&nbsp;
  <a href="https://sendm8.com/pricing">Pricing (it’s free)</a>
  &nbsp;·&nbsp;
  <a href="docs/self-hosting.md">Self-host</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-AGPL--3.0-e23b1e?style=flat-square" alt="Licence: AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/runs_on-Cloudflare_free_plan-f6c744?style=flat-square&labelColor=16140f" alt="Runs on the Cloudflare free plan">
  <img src="https://img.shields.io/badge/declared_value-0.00-16140f?style=flat-square&labelColor=e23b1e" alt="Declared value: 0.00">
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/m8team/sendmate"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"></a>
</p>

<p align="center">
  <img src=".github/assets/sorting.gif" alt="Meanwhile, at sendm8: a friendly message is received, spam-checked, stored and delivered to email and Discord. Then a spam bot's message is stopped at the spam check and returned to sender." width="880">
</p>

<p align="center"><img src=".github/assets/waves.svg" alt="" width="100%" height="28"></p>


## The 30-second setup

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/clock-dark.png">
  <img align="right" src=".github/assets/clock-light.png" alt="0:30" width="180">
</picture>

**Paste one URL. That’s the setup.**

```html
<form action="https://sendm8.com/f/you@example.com" method="POST">
  <input name="email" type="email" required>
  <textarea name="message"></textarea>
  <input type="text" name="_gotcha" style="display:none">
  <input type="hidden" name="_via" value="readme">
  <button>Send</button>
</form>
```

1. **Point your form at sendm8.** Set the `action` to `sendm8.com/f/` plus your email. Keep your own HTML, styling and fields.
2. **Send a test.** Fill it in yourself. We email you once to check the address is really yours.
3. **Click confirm. Done.** That first submission is delivered, and so is every one after it. Sign in later for a private form ID, the dashboard inbox and more.

> [!TIP]
> **Moving from Formspree?** Change the `action` URL. `_replyto`, `_subject`, `_next`, `_gotcha` and `_cc` work the same. Using `@formspree/react`? Swap it for [`@sendm8/react`](https://www.npmjs.com/package/@sendm8/react): same API, two-line change. The [migration guide](https://sendm8.com/docs/formspree) covers `fetch` and AI-assisted migrations too.
>
> **Using an AI assistant?** Point it at [sendm8.com/llms.txt](https://sendm8.com/llms.txt), the docs as Markdown.
>
> **Want JSON back instead of a redirect?** Send `Accept: application/json`. See the [AJAX guide](https://sendm8.com/docs#ajax).

## Waitlists and newsletters: sign-up lists

A form sends you what people write. A **sign-up list** keeps the addresses people sign up with: post to `/l/` instead of `/f/`.

```html
<form action="https://sendm8.com/l/you@example.com" method="POST">
  <input name="email" type="email" required>
  <input type="text" name="_gotcha" style="display:none">
  <button>Join the waitlist</button>
</form>
```

- Each person gets a place on the list. With `Accept: application/json` the answer is `{ "ok": true, "position": 1204, "count": 1204 }`, so your page can say “You’re number 1,204”.
- **sendm8 never emails anyone on a list**: no welcome email, no double opt-in, no newsletter. You see the people in the dashboard, remove anyone who asks, and export the list as CSV for the tool you send with.
- A `_consent` field keeps what each person agreed to, with the time and the page, as their consent record.

The [lists docs](https://sendm8.com/docs/lists/) have the rest: responses and error codes, the public count, spam protection, export and limits.

## Let your AI set it up

There’s no account or API key to get, so a coding agent or site builder can add a working form on its own.

- **Claude Code:** `/plugin install sendm8 --marketplace m8team/sendmate` adds contact-form and waitlist skills and the MCP server.
- **Any MCP client:** `https://sendm8.com/mcp` (no sign-in). It returns form code for your framework, sign-up list code, the docs and the limits.
- **Lovable, Bolt, v0, Muse, Grok and Freebuff:** each [guide](https://sendm8.com/guides/) has a prompt to paste into the builder’s chat.
- **Everything else:** point it at [sendm8.com/llms.txt](https://sendm8.com/llms.txt), or straight at [setup.md](https://sendm8.com/setup.md) for a contact form and [setup-waitlist.md](https://sendm8.com/setup-waitlist.md) for a waitlist.

## What’s in the box

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/postmark-dark.png">
  <img align="right" src=".github/assets/postmark-light.png" alt="Postmark: Sorting office, paid by nobody, 0.00" width="250">
</picture>

**Everything’s included. Declared value: nothing.**<br>
Every feature and every limit. There’s one plan, so this is all of it.

| No. | Contents | Qty / limit | Value |
|:---|:---|:---|---:|
| 001 | **Forms and a dashboard inbox.** Search, star, filter, bulk-tidy, and a spam folder to double-check. | 100 forms<br>1,000 / form / month | 0.00 |
| 002 | **Email notifications.** Instant up to the daily cap, then one tidy digest instead of forty pings. | 50 instant / day<br>∞ with your own key | 0.00 |
| 003 | **Discord, Slack, Telegram and signed webhooks.** Automatic retries and a “send test” button on every channel. | ∞ | 0.00 |
| 004 | **Spam and abuse protection.** Five layers, a phishing guard, a public report page. | 5 layers | 0.00 |
| 005 | **File uploads** to R2, with hard storage caps. | 5 MB / file | 0.00 |
| 006 | **CSV and JSON export.** It’s your data. There’s no fee to get it back. | ∞ | 0.00 |
| 007 | **Zero-signup endpoints** you can claim later. | 200 / month until claimed | 0.00 |
| 008 | **Sign-up lists** for waitlists and newsletters. We keep who signed up and never email them: export the CSV to your own tool. | 10,000 / list | 0.00 |
| 009 | **The source code.** All of it, self-hostable in one click. | AGPL-3.0 | 0.00 |
| | | **Total** | **0.00** |

## Postage

**Use our stamps, or bring your own.** Our sender is free with zero setup: hit the daily cap and the rest arrive in tonight’s digest, so nothing is dropped. Or plug in your [Resend](https://resend.com) key and go unlimited, from your own domain. The key is encrypted at rest and never shown in full again. [Connect Resend in 2 minutes](https://sendm8.com/docs#byok).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/pstamp-ours-dark.png">
    <img src=".github/assets/pstamp-ours-light.png" alt="Postage stamp: our sender, 10 instant emails a day, then a daily digest" width="230">
  </picture>
  &nbsp;&nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/pstamp-yours-dark.png">
    <img src=".github/assets/pstamp-yours-light.png" alt="Postage stamp: your Resend key, unlimited emails a day from your own domain" width="230">
  </picture>
</p>

## Sorting office rules

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/stamp-return-dark.png">
  <img align="right" src=".github/assets/stamp-return-light.png" alt="Return to sender" width="320">
</picture>

**Spam gets returned to sender.** Five layers, cheapest first. Most bots fall at the first one.

1. **Honeypot.** A hidden field only bots fill in. Costs your real visitors nothing.
2. **Rate limits and blocklists.** 10 a minute per visitor, per form. Repeat offenders are blocked by hashed IP, never stored raw.
3. **Heuristics.** Link-stuffing, known spam phrases, throwaway email domains, keyboard-mash gibberish.
4. **Turnstile challenge.** Borderline? The visitor gets a quick Cloudflare Turnstile check. No puzzles about traffic lights.
5. **AI score.** Optional. Runs after the submission is stored, so it never slows anyone down.

Spam isn’t deleted straight away. It waits in your spam folder for 30 days, and one click on “Not spam” delivers it as normal.

> [!IMPORTANT]
> **Phishing guard.** Forms that ask for passwords, card numbers or seed phrases are held for review, not delivered. Free form backends get used for phishing. Not this one.

## Run your own post office

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/barcode-dark.png">
  <img align="right" src=".github/assets/barcode-light.png" alt="SM8-OPEN-SOURCE" width="200">
</picture>

Every line running on sendm8.com is in this repo. Fork it, change it, run it on your own Cloudflare account.

- One Worker and one D1 database
- Fits Cloudflare’s free plan, with usage alerts and load shedding built in
- Your limits, in one config file

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/m8team/sendmate)

Prefer your own server? There’s a [Docker image](docs/self-hosting.md#docker) that runs the same Worker in workerd, with everything stored on one volume.

The full walkthrough is in [docs/self-hosting.md](docs/self-hosting.md), and the webhook format is in [docs/webhooks.md](docs/webhooks.md). If we ever vanish, your forms don’t have to.

## How we stack up

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/stamp-trash-dark.png">
  <img align="right" src=".github/assets/stamp-trash-light.png" alt="No trash talk" width="240">
</picture>

Free plans only, taken from each service’s own pricing page and docs. Checked 15 Sep 2026, with sources at [sendm8.com/guides/best-formspree-alternatives](https://sendm8.com/guides/best-formspree-alternatives/). Plans change, so if something’s out of date, [tell us](https://github.com/m8team/sendmate/issues) and we’ll fix it.

| Free plan | **sendm8** | Formspree | Web3Forms | FormSubmit |
|---|---|---|---|---|
| Free submissions / month | **1,000 per form** | 50 | 250 | No cap stated |
| Forms | **Up to 100** | Unlimited | Unlimited | Unlimited |
| Works without signing up | **Yes, email in the URL** | No, account needed | Verify your email for a key | Yes, email in the URL |
| Stored submissions + export | **Dashboard, CSV + JSON** | 30-day archive, export on paid plans | 30-day history, CSV | 30 days, API only |
| Webhooks + chat apps | **Webhooks, Discord, Slack, Telegram** | Discord, Slack, Telegram | Paid plans | Webhooks |
| File uploads | **5 MB a file** | Paid plans | Paid plans | Yes |
| Custom redirect | **Yes** | Paid plans | Same domain only | Yes |
| Open source, self-hostable | **Yes, AGPL-3.0** | Not listed | Not listed | Not listed |
| Cheapest paid plan | **There isn’t one** | $15/mo | $16/mo, billed yearly | None listed |

**Fair’s fair.** FormSubmit needs no account at all. Formspree runs a machine-learning spam filter on every plan, and free forms can post to Discord, Slack and Telegram. Web3Forms adds hCaptcha to free forms with no setup.

Checked against each service’s own pricing and docs on 28 Oct 2026; Web3Forms’ plan size and price are as of 15 Sep 2026, because its pricing page couldn’t be re-read. The full, sourced comparisons (Getform and Basin too) are at [sendm8.com/vs/formspree](https://sendm8.com/vs/formspree/).

## Behind the counter

| Path | What |
|---|---|
| `worker/` | Cloudflare Worker: form and sign-up list endpoints, delivery, dashboard API, auth, cron jobs |
| `web/` | Astro + Vue site and dashboard, served by the Worker as static assets |
| `wrangler.jsonc` | Worker config (at the root so "Deploy to Cloudflare" works) |
| `packages/shared/` | Limits and API types shared by both |
| `docs/` | [Self-hosting](docs/self-hosting.md), [webhooks](docs/webhooks.md) |

```sh
npm install
cp .dev.vars.example .dev.vars   # fill in secrets, uncomment the local-only lines
npm run db:migrate:local -w worker
npm run dev                       # http://localhost:8787 (Dev sign-in on the sign-in page)
npm test                          # worker + web tests
npm run test:coverage             # fails below 70% coverage
```

## Licence

[AGPL-3.0](LICENSE). Built by the sendm8 contributors.

<p align="center"><img src=".github/assets/waves.svg" alt="" width="100%" height="28"></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/stamp-delivered-dark.png">
    <img src=".github/assets/stamp-delivered-light.png" alt="Delivered" width="220">
  </picture>
</p>

<h3 align="center">Got a form? Send it, mate.</h3>
<p align="center"><code>https://sendm8.com/f/you@example.com</code></p>
