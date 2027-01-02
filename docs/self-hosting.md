# Self-hosting sendm8

sendm8 runs on a single Cloudflare Worker with D1 (database), R2 (file uploads) and Workers AI (spam scoring). Everything fits the **Cloudflare free plan**, though R2 asks for a card on file (see [File uploads](#file-uploads-r2)). The only paid thing you might want is Resend Pro, if you outgrow Resend's free 100 emails a day.

## One click

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/m8team/sendmate)

Cloudflare forks the repo into your GitHub account, creates the D1 database, asks for the settings below, builds the site, deploys, and runs the database migrations. Your instance comes up at `https://sendm8.<your-subdomain>.workers.dev`.

**What you'll be asked for:**
- **Required:** `BETTER_AUTH_SECRET`, `IP_HASH_SECRET` and `ENCRYPTION_KEY`. Generate each with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
- **For sign-in:** a GitHub OAuth app (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`). Its callback is `{your URL}/api/auth/callback/github`. Addresses that already have a confirmed form can also [sign in with a code by email](#sign-in-with-a-code-by-email).
- **For emails:** `RESEND_API_KEY` and `EMAIL_FROM`, with the sending domain verified in Resend. Without a key, emails are only logged.
- **Everything else is optional:** `APP_URL`, `ADMIN_EMAILS`, Google sign-in, Turnstile, `ALERT_WEBHOOK_URL`, and `RESEND_WEBHOOK_SECRET` (bounce handling).

`APP_URL` can stay blank at first. The Worker adopts the first URL it's visited on, so you can create the OAuth app once you know the URL. **Set `APP_URL` explicitly when you add a custom domain.**

## By hand

You'll need a Cloudflare account, Node 22.23.4 or newer (see `.node-version`), a Resend account and a GitHub OAuth app.

```sh
git clone https://github.com/m8team/sendmate && cd sendmate
npm install
npx wrangler login
```

### Settings and secrets

Every setting in [`.dev.vars.example`](../.dev.vars.example) is a Worker secret. Set the ones you need:

```sh
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler secret put IP_HASH_SECRET
npx wrangler secret put ENCRYPTION_KEY      # exactly 32 bytes, base64. Keep a copy: losing it makes stored keys unreadable.
npx wrangler secret put APP_URL             # e.g. https://forms.example.com
npx wrangler secret put EMAIL_FROM          # e.g. "Forms <notify@example.com>"
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
# optional: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_EMAILS, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, ALERT_WEBHOOK_URL, RESEND_WEBHOOK_SECRET
```

`DEV_LOGIN` is for local development only. **Never** set it in production (it's ignored anyway unless both `APP_URL` and the request are `http://localhost`).

### Deploy

```sh
npm run build                                           # builds web/ (the site the Worker serves)
npm run deploy                                          # migrates (once the database exists) then deploys; creates the database on a first deploy
npx wrangler deploy --domain forms.example.com         # optional: attach your own domain (must be a zone in your account)
```

You don't need the database id in `wrangler.jsonc`. Later deploys reuse the database bound to the Worker, and migrations find it by name. Wrangler may offer to write the id in after the first deploy. That's fine to keep in your own fork, but pull requests to the main sendm8 repo must not include it (CI checks), because the Deploy button needs the file without one.

sendm8.com itself deploys with `npm run deploy:sendm8`, which does the same thing with `--domain sendm8.com`.

## Docker

Prefer your own server to a Cloudflare account? The same Worker runs in a container, in [workerd](https://github.com/cloudflare/workerd) (Cloudflare's open-source runtime), with the database and uploaded files kept on a volume at `/data`.

```sh
cp .dev.vars.example docker/sendm8.env   # fill it in: see below
docker compose -f docker/compose.yml up -d --build
```

Or without Compose:

```sh
docker build -t sendm8 .
docker run -d --name sendm8 -p 127.0.0.1:8787:8787 -v sendm8-data:/data --env-file docker/sendm8.env sendm8
```

**Settings.** Use the same names as [Settings and secrets](#settings-and-secrets), as environment variables. `APP_URL`, `BETTER_AUTH_SECRET`, `IP_HASH_SECRET` and `ENCRYPTION_KEY` are required: the container won't start without them. Set `APP_URL` to the public address, such as `https://forms.example.com`. For email you still need Resend (`RESEND_API_KEY` and an `EMAIL_FROM` on a domain you've verified there), and for sign-in a GitHub or Google OAuth app with the callback `{APP_URL}/api/auth/callback/github` (or `/google`), unless a [code by email](#sign-in-with-a-code-by-email) is enough for you. `docker/*.env` is git-ignored and kept out of the image.

**Put HTTPS in front.** The container speaks plain HTTP on port 8787. Run it behind a reverse proxy such as Caddy, Traefik or nginx, and set `TRUST_PROXY=1` so sendm8 reads the visitor's address from `X-Forwarded-For`. Rate limits and spam checks are per visitor, so without it every visitor looks like your proxy. Only set it when the container can't be reached except through that proxy.

**What's different from Cloudflare:**

- **No AI spam check.** Workers AI only runs on Cloudflare, so the Docker build leaves it out. The honeypot, rate limits, spam heuristics and [Turnstile](#settings-and-secrets) all still work.
- **One container only.** The database is a SQLite file on the volume and rate limits are counted in memory, so don't run several copies against the same data.
- **Scheduled jobs run on a timer** inside the container (retries every minute, digests, usage checks and cleanup hourly), on the same schedule as `triggers.crons` in `wrangler.jsonc`.
- **It runs through Wrangler's local mode**, the same runtime Cloudflare uses, started by `docker/server.mjs`. That suits personal and small-team use. For a busy public instance, Cloudflare is the better home.

**Updating.** Pull, rebuild and restart. Migrations run each time the container starts.

```sh
git pull
docker compose -f docker/compose.yml up -d --build
```

**Backups.** Everything is in the `/data` volume. Stop the container for a moment so the database is consistent, then archive the volume:

```sh
docker compose -f docker/compose.yml stop
docker run --rm -v sendm8_sendm8-data:/data -v "$PWD":/backup busybox tar czf /backup/sendm8-data.tgz /data
docker compose -f docker/compose.yml start
```

(Compose prefixes the volume with the project name, `sendm8_` here. Check with `docker volume ls`.)

## Sign in with a code by email

The sign-in page also offers a six-digit code by email. A code goes only to an address sendm8 already knows and has confirmed: one with a confirmed form or list, or the address an account signs in with. Every other address gets the same answer on the page and no email, so nobody can use the form to find out which addresses use your instance.

**What it needs.** Resend, the same as every other email (`RESEND_API_KEY` and `EMAIL_FROM`). If `RESEND_API_KEY` is blank, the code email is written to the Worker's log instead of sent, code included.

**After confirming a form.** If the form's address has no account yet, the page that follows has an **Open your dashboard** button. It makes the account for that address and signs the owner in, without a second email. It works once, in the browser that confirmed, for `signInCodeMinutes`. An address that already has an account gets the usual sign-in link instead: anyone can set off a confirmation email, so the button never opens an existing account.

**It works without an OAuth app.** If you don't set up GitHub or Google, you can still sign in with a code:

1. Point a form at your address, such as `https://forms.example.com/f/you@yourbusiness.com`, and send it one submission.
2. Open the link in the confirmation email and click **Yes, deliver them**.
3. Click **Open your dashboard** on the page that follows.

After that, sign in from the sign-in page: enter the same address under **Email me a code**, then type the code from the email.

The GitHub and Google buttons still show. They fail until their OAuth apps are set.

**If your instance had no sign-in set up.** Before this, an instance without an OAuth app let nobody sign in. Now anyone who has confirmed a form or list on it can: by code, and with the button after confirming. To keep it closed, set `signInCodesPerInboxPerDay` to `0` (see **Turn it off** below).

**Limits.** These are in `packages/shared/src/limits.ts`, and you can change them with [`LIMITS_JSON`](#tuning-limits):

| Limit | Default | What it does |
|---|---|---|
| `signInCodesPerInboxPerDay` | 5 | Code emails one inbox gets a day. Past it, nothing is sent and the last code stops working. |
| `signInCodeRequestsPerIpPerDay` | 20 | Requests one IP (an IPv6 /64 counts as one) can make a day, whatever the address. Counted in D1. |
| `signInCodeEmailsPerDay` | 300 | Code emails across your whole instance a day, so codes can't use up the email budget that confirmations and notifications need. Past it, nothing is sent until midnight UTC, and `ALERT_WEBHOOK_URL` gets one alert that day. |
| `signInCodeMinutes` | 10 | How long a code works. |
| `signInCodeAttempts` | 3 | Wrong tries before a code stops working. |

Code emails also count against `systemEmailsPerDay`. On top of the daily limits, the `RL_PUBLIC_ACTIONS` rate limiter allows each IP 10 requests a minute for codes, and another 10 for trying them. The Docker build counts that limiter in memory, and the daily counts in its database, so both apply there too. Behind a proxy, set `TRUST_PROXY=1`, or every visitor shares your proxy's limits.

**Turn it off.** Set `signInCodesPerInboxPerDay` to `0`:

```jsonc
"vars": { "LIMITS_JSON": "{\"signInCodesPerInboxPerDay\": 0}" }
```

The page then says that signing in with a code is off here, whichever address is typed in. This also removes the **Open your dashboard** button from the page that follows confirming a form, which signs in the same way.

## File uploads (R2)

File uploads are on in [`wrangler.jsonc`](../wrangler.jsonc), and the `sendm8-files` bucket is created on the first deploy. R2 needs a payment method on your Cloudflare account, although the free tier covers 10 GB and sendm8 enforces caps below that (`packages/shared/src/limits.ts`).

**No card on your account?** The deploy fails until R2 is enabled. Delete the `r2_buckets` block instead: file inputs are then ignored and submissions still come through.

## AI spam scoring (Workers AI)

The `ai` binding is on in `wrangler.jsonc` and needs no payment method. Form owners switch on AI spam scoring per form. Checks are capped by `aiSpamChecksPerDay`, which fits Workers AI's free allowance. Delete the `ai` block to remove the option.

## Tuning limits

Every limit lives in `packages/shared/src/limits.ts`, and the defaults there fit the free plans. To override them per deployment without a code change, set the `LIMITS_JSON` var in `wrangler.jsonc`. The Worker enforces the result, and the marketing site and dashboard are built with the same values, so they quote what you enforce:

```jsonc
"vars": { "LIMITS_JSON": "{\"systemEmailsPerDay\": 1500, \"instantEmailsPerUserPerDay\": 50}" }
```

Typical reasons: you upgraded Resend (raise `systemEmailsPerDay`), or you're the only user (raise the per-form quotas).

> [!IMPORTANT]
> The `LIMITS_JSON` in this repo's `wrangler.jsonc` is sendm8.com's, which sends through Resend Pro. If you deploy from it on Resend's free plan, blank it (`"LIMITS_JSON": ""`), or the Worker will try to send more emails a day than Resend allows. The Docker image ignores it and reads `LIMITS_JSON` from its environment instead.

The platform ceilings live there too, set for the free plan. If you move to Workers Paid ($5/mo), raise them to match:

```jsonc
"vars": { "LIMITS_JSON": "{\"databaseMaxBytes\": 10737418240, \"queriesPerInvocation\": 1000}" }
```

| Key | Default | What it does |
|---|---|---|
| `databaseMaxBytes` | 500 MB | The D1 size cap that usage alerts and load shedding measure against. 10 GB on Workers Paid. |
| `queriesPerInvocation` | 50 | D1 queries one cron run or bulk action may use before leaving the rest for later. 1,000 on Workers Paid. |
| `submissionRetentionDays` | 0 (keep forever) | Delete submissions and their files older than this, nightly at 03:00 UTC. Update your privacy policy if you turn it on. |
| `newFormsPerDomainPerHour` | 3 | Addresses at one email domain that can get a new no-account form or list (test posts included) within any hour. The next gets 429 `domain_forms_paused`, nothing is stored and nobody is emailed. An address stops counting once its owner confirms it or signs in with it. Domains whose addresses belong to unrelated people (`gmail.com`, `t-online.de`, `naver.com`…) don't count: they're listed in `packages/shared/src/mail-providers.ts`, so add yours there if it's missing. Endpoints already open, and forms made in accounts, are unaffected. 0 turns it off. |
| `bouncesPerDomainPerDay` | 2 | Hard bounces and spam complaints from one email domain in a UTC day before no new no-account form or list (test posts included) opens for an address there until midnight UTC. Refused requests get 429 `domain_bouncing`, and `ALERT_WEBHOOK_URL` gets one alert per domain that day. Endpoints already open there, and forms already confirmed, are unaffected. Big mail providers such as `gmail.com` never count. Needs the Resend webhook (see [Bounces and complaints](#bounces-and-complaints)). 0 turns it off. |
| `pendingFormRetentionDays` | 30 | Delete no-account forms still waiting for their owner to confirm after this many days, with their submissions and files, nightly at 03:00 UTC. A form whose confirmation link still works is kept until it expires. 0 keeps them. |

## Staying on the free tier

| Limit (free) | What sendm8 does |
|---|---|
| 100k D1 writes/day | ~3 writes per submission. The hourly check alerts at 70% and 90%, and above 90% it stops storing spam and pauses new zero-signup endpoints. |
| 500 MB per D1 database | Roughly 150–250k stored submissions. Same 70%/90% alerts and load shedding. Spam is purged after 30 days; set `submissionRetentionDays` to purge everything older than that too. |
| 50 D1 queries per invocation | Cron jobs and bulk actions stop before the cap and pick up the rest on the next run. |
| 10 ms CPU/request | Sign-in by OAuth or a one-time code, so no password hashing; capped body sizes, small cron batches |
| 100 Resend emails/day | 10 instant emails per account per day, then a daily digest. BYOK Resend keys bypass it entirely. |
| 10 GB R2 | Per-account and platform-wide byte caps (9 GB hard stop) |

## Bounces and complaints

When an email to an address hard-bounces (the mailbox doesn't exist) or the recipient marks it as spam, sending there again only damages your sender reputation. Resend can tell sendm8 about both, and sendm8 then stops emailing that address: confirmations, reminders, warnings, digests and notifications. It also tags the address as **Bounced** in the dashboard, and posts to `ALERT_WEBHOOK_URL` so you can reach the person another way.

1. In Resend, open **Webhooks** and add an endpoint at `https://your-domain/api/webhooks/resend`, with the events **email.bounced**, **email.complained** and **email.suppressed**.
2. Copy the endpoint's signing secret (it starts `whsec_`) and set it: `npx wrangler secret put RESEND_WEBHOOK_SECRET`.

Resend also keeps its own suppression list, and quietly doesn't send to an address on it. **email.suppressed** is how sendm8 finds out, and tags the address as bounced. To start emailing an address again, take it off Resend's list (open the email in Resend, then **See details**) and delete its row from `email_suppressions`. If you only do one, it stays blocked.

Only hard bounces count. Soft ones (a full mailbox, a server outage) can recover, so they're ignored. Without the secret the endpoint answers 404, and requests with a missing, wrong or stale signature are refused.

Bounces also feed a breaker on new email endpoints. Someone can open no-account endpoints for made-up addresses at a company's domain, and every confirmation email to one bounces. Once `bouncesPerDomainPerDay` (2) addresses at one domain hard-bounce or complain in a UTC day, no new no-account form or list opens for an address at that domain until midnight UTC: the request gets 429 `domain_bouncing`. It counts every email sendm8 sent there, not only confirmations, since the webhook doesn't say which email bounced. Endpoints already open at that domain keep taking messages, and confirmed forms there keep delivering. Big mail providers, such as `gmail.com` and `outlook.com`, never count. When it trips, `ALERT_WEBHOOK_URL` gets one alert for that domain that day.

## Admin

Admins (`ADMIN_EMAILS`, signed in with a verified email) get the admin console at `/app/admin`. It works on a phone, so you can act during an attack from wherever you are. Every action is also available at `/api/admin/*`, and every one of those routes answers 404 to anyone who isn't an admin.

| Page | What it's for |
|---|---|
| **Overview** (`/app/admin`) | This clock hour's new no-account forms against the hourly cap (`zeroSignupFormsPerHour`), today's busiest inboxes by confirmation emails, then new forms, submissions, spam and emails in the last hour and day against their usual level, the emergency switch, growth and usage. **Refused form submissions** counts what forms turned away in the last 14 days by error code, then by form, so you can see whose messages are being lost. |
| **Live** (`/app/admin/live`) | Newest submissions or new forms with every request detail: owner address, country, IP hash, site, user agent, spam reasons, and what the visitor wrote. Filter by any of them, see the biggest groups in the window (identical messages included), and disable matching unconfirmed forms in bulk. Live shows only what was stored: a refused request, such as one through Tor or from a blocked IP, never appears. Country, IP hash, site and domain filters look back 7 days at most. |
| **Forms**, **Users** | Search, then open a form or an account to disable, restore, block, suspend or (for a form without an account) delete. |
| **Blocks** | Everything blocked, and suspending a user by id. |
| **Reports**, **Errors** | Abuse reports and grouped errors. |

Submission contents show as plain text. Uploaded files show by name and size only, with no download link. A field that asks for a password, card number or seed phrase (the names in `PHISHING_FIELDS`, `worker/src/pipeline/spam.ts`) stays hidden until you select **Show**, as do the card details in a message held for having them, and never appears in a row's one-line preview or in the message groups.

### Block a website

A website block refuses submissions whose `Origin` or `Referer` header names that host or any subdomain of it. Blocking `example.com` covers `www.example.com` and `shop.example.com`, but not `badexample.com`. Blocking `www.example.com` doesn't cover `example.com`. The visitor sees "Submissions from this website have been blocked." (error code `site_blocked`).

Browsers send these headers truthfully, but a script can fake them or leave them out. A website block stops a form embedded on that site, not someone posting directly.

A website block on a hosting suffix shared by many unrelated sites, such as `github.io`, `pages.dev`, `netlify.app`, `vercel.app` or `co.uk`, covers every site under it. To block one, type the suffix again in the confirmation box on the **Blocks** page, which says how many forms got a submission from there in the last 7 days. Through the API, send the suffix again as `confirm`; without it the request fails with 422 `confirm_required`. The list is `SHARED_HOSTING_SUFFIXES` in `packages/shared/src/shared-hosts.ts`. It covers common hosting platforms, site builders and country second-level domains, not the whole public suffix list.

An email block also covers the address's `+tags`, on every domain. On a few mail hosts a `+tag` is a separate mailbox, so blocking `kim@` there also blocks a `kim+shop@` that belongs to someone else. An untagged Gmail or Googlemail address is stored as its inbox, so it covers every dotted spelling too: blocking `kim.lee@gmail.com` stores `kimlee@gmail.com`, which stops `k.imlee+1@gmail.com`.

A domain block on a big mail provider, such as `gmail.com` or `outlook.com`, refuses every endpoint on it and every visitor who gives an address there. To block one, type the domain again in the confirmation box on the **Blocks** page. The box says how many no-account forms it would cut off. Through the API, send the domain again as `confirm`; without it the request fails with 422 `confirm_required`.

### Stop new email endpoints during an attack

If someone is creating email endpoints to flood an inbox with confirmation emails, select **Switch off…** under **New no-account forms** on the Overview page. While it's off, a submission that would create a new email endpoint is refused with a 503 and the error code `new_endpoints_paused`. Existing endpoints and forms in an account keep working. A banner on every admin page reminds you it's off until you switch it back on.

The hourly cap pauses new no-account forms by itself once `zeroSignupFormsPerHour` (100) open in one UTC clock hour, until the next hour starts. The same banner shows it, with the time new forms resume.

Both sit next to load shedding, which the hourly cron turns on by itself when D1 nears its limits and which ends with the UTC day.

## Uptime monitoring

The Worker can't report its own outage, so [`.github/workflows/uptime.yml`](../.github/workflows/uptime.yml) checks `/health` from GitHub every 10 minutes. `/health` returns 503 if the database doesn't answer. After three failed tries it posts to your alert webhook, and GitHub emails you about the failed run.

It only runs on the main sendm8 repository. In your own fork, change the `if:` line and the URL to your domain, then add the webhook as a repository secret:

```sh
gh secret set ALERT_WEBHOOK_URL
```

GitHub pauses scheduled workflows on repositories with no activity for 60 days; any push turns it back on.

## Spam summaries

When the filters move something to spam, the owner gets one email about it, at most once a week, listing close calls (scores from 0.8 to 0.95) worth a second look. Summaries use the lowest-priority slice of the system email budget, so they never crowd out notifications; if the day's budget is spent they wait for the next hourly run. Owners who turned notifications off for a form don't get them.

## Alerts and error tracking

Set `ALERT_WEBHOOK_URL` to a Discord or Slack incoming webhook and sendm8 posts there when:

| Alert | When |
|---|---|
| Usage | D1 writes, system emails, file storage or database size pass 70% or 90% of their limit (once each per day) |
| Error | A new error appears in the Worker or a visitor's browser, a resolved one comes back, or one reaches 10, 100 or 1,000 occurrences |
| Error that couldn't be saved | Recording an error fails, usually because the database itself is failing, so it won't be on the Errors page. Says what failed, where, and why it couldn't be saved. It needs nothing from the database, so instead of the daily cap each Worker instance sends at most one every 5 minutes, and the next one says how many more it couldn't save meanwhile. |
| Resend key rejected | Resend refuses `RESEND_API_KEY` or the sending domain (at most hourly) |
| Notifications given up on | Notification emails sent through your own `RESEND_API_KEY` that will never reach their owner: Resend refused them for good, or every retry failed. Checked hourly, as one alert with a count per reason: for the first of the day (UTC), then at 10, 100 and 1,000. An owner's own webhook, chat channel or Resend key failing doesn't count, nor does an address that bounced. |
| AI spam checks | 80% of `aiSpamChecksPerDay` (600) are used, and again when they run out (once each per day). Without them, messages are delivered without an AI spam score until midnight UTC. |
| Form flagged | Enough abuse reports flag a form and its submissions are held |
| Too many new endpoints for a domain | A new no-account form or list is refused because `newFormsPerDomainPerHour` (3) addresses at its domain already got one within an hour. Once per domain an hour. |
| Submission held | The phishing guard holds a submission (once per form per day), or one text opens `sameTextForms` (3) new `/f/you@example.com` forms for different people within `sameTextMinutes` (10). From the third on, those messages are held and their addresses aren't emailed (once per text an hour; set `sameTextForms` to 0 to turn it off). A genuine one can be let through on the form's admin page. |
| New sign-up / new form | Someone creates an account or a form. Email addresses are partly hidden. |
| New sign-up list | Someone creates a list, or a first sign-up opens a `/l/you@example.com` one |
| List nearly full / full | A no-account list reaches 80% of its cap, or the cap (its owner is emailed too) |
| List filling fast | A list takes `listSurgeSignUps` (100) sign-ups within `listSurgeMinutes` (60). Nothing is refused: the alert says how many IP addresses were behind them and how many named no page, which is how a script differs from a launch. Once per list an hour; set `listSurgeSignUps` to 0 to turn it off. |
| List asks for sensitive-looking fields | A list's sign-up form sends a password-like field (refused, never kept) or one a waitlist rarely needs, such as a one-time code or bank details (kept for the owner). Field names only. Once per list a day. |
| Found us via | Someone answers "How did you hear about sendm8?" (asked once, skippable) |

Each kind is capped at `opsAlertsPerTypePerDay` (50) a day, so a spam wave can't flood the channel. Mentions are disabled, so a form called "@everyone" can't ping anyone.

Errors work like Sentry issues: occurrences are grouped by fingerprint, with a count, first and last seen, the latest stack trace and context (route, page, browser). Browser errors come from the site and dashboard through `POST /api/errors`. Emails and tokens are scrubbed before anything is stored or posted. Review and resolve them on the **Errors** page (`/app/admin/errors`). Up to `errorEventsPerDay` (500) are recorded a day, and groups are deleted `errorRetentionDays` (30) after they were last seen.

D1 sometimes fails a query for a moment on its own side, with an error such as `D1 DB is overloaded. Requests queued for too long.` When D1 fails a query with one of the errors Cloudflare lists as transient, the Worker sends it again, up to twice: first after 0.15–0.3 seconds, then after 0.45–0.9 seconds. A statement that writes is sent again only when the error means D1 turned it away before running it, so nothing is stored or counted twice. No retry starts more than 5 seconds after the query's first try, and one request or scheduled run makes at most 4 retries in all. When a retry works, the visitor sees no error and Workers Logs gets a `D1 query succeeded on a retry` warning, with no alert. When the query still fails, the request fails as it would without retries: the error is recorded, or you get the **Error that couldn't be saved** alert if the database can't record it either. Recording an error is never retried, so a failing database gets no extra load from it.

## Feedback from your users

The dashboard can offer **Send feedback** at the bottom of the sidebar, beside the language menu. It sends a bug report or a feature request to one of your own forms. **Need more?**, shown beside the monthly and daily limits, opens the same dialog and asks what the person needs and what they'd pay for it. The form is set by `feedbackEndpoint` in [`web/src/config/site.ts`](../web/src/config/site.ts).

The dashboard only offers it when that form is on the instance it's served from. The value in this repo is sendm8.com's own form, so a copy deployed anywhere else shows no **Send feedback** or **Need more?**, and nothing goes to sendm8.com.

To get your users' feedback, create a form in your dashboard and put its endpoint there, then rebuild and deploy:

```ts
feedbackEndpoint: 'https://forms.example.com/f/k3x9q2m7ab',
```

To remove both entirely, set it to `''`.

Each message arrives as a submission on that form. It has the fields `kind` (`bug`, `feature` or `more`), `message`, `would_pay` (only from **Need more?**, if they answered), `page` (the dashboard path, with any form or list id replaced by `[id]`), `language` and `browser`. The subject is "Bug report", "Feature request" or "Need more", and the sender's account address is the reply-to unless they untick it. The dialog lists every field before it's sent.

On sendm8.com, the monthly-limit emails also end with a **Need more?** link that writes to hello@sendm8.com. Your copy's emails leave that line out, whatever `feedbackEndpoint` is set to.

## Privacy policy and terms

`/privacy` and `/terms` are built from [`docs/legal/`](legal/). They name m8team, which runs sendm8.com, as the operator. If you run a public instance, replace the operator, contact emails and governing law with your own, and have them checked.

## Updating

```sh
git pull
npm install
npm run build && npm run deploy
```

## Backups

```sh
npx wrangler d1 export sendm8 --remote --output backup.sql
```

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars    # fill in the three random secrets, and uncomment the two local-only lines at the bottom
npm run db:migrate:local -w worker
npm run dev                       # builds web/, then serves everything on http://localhost:8787
```

The sign-in page shows a **Dev sign-in** button on localhost, so you don't need OAuth apps locally. Add `ADMIN_EMAILS=dev@sendm8.local` to `.dev.vars` to see the admin page.
