<!-- Written for sendm8.com, run by m8team. Not legal advice. Self-hosting? Replace the operator details with your own. -->

# Privacy policy

_Last updated: 27 December 2026_

sendm8 ("we") is a free form backend operated by m8team, a small group of people based in the United Kingdom (hello@sendm8.com). m8team isn't a registered company. This policy covers two groups of people:

- **Form owners:** people who sign in to sendm8 or set up a form or a sign-up list.
- **Visitors:** people who fill in a form that uses sendm8, including signing up to a list.

We don't sell data, show ads, or use form submissions to train AI models.

## What we collect

### When someone submits a form

- **The fields in the form**, exactly as submitted, plus any uploaded files (if the form owner enabled uploads).
- **Technical details:** a one-way hash of the IP address (we never store the raw IP), the country Cloudflare reports for the request, the browser's user agent, and the page the form was on (referrer).
- **Spam signals:** a spam score and the reasons for it.

Submissions belong to the form owner. We store them to deliver them and to show them in the owner's dashboard. We may look at submissions when investigating abuse or fixing a problem with a form. If you submitted a form and want your data removed, contact the website owner. If you can't reach them, contact us.

### When someone signs up to a list

A sign-up list is a waitlist or newsletter box that keeps its sign-ups with sendm8. When you sign up to one, we store:

- **What the sign-up form sends:** your email address as you typed it, and your name and up to 10 other fields if the form asks for them. Fields that look like passwords or card numbers are never kept.
- **A consent record:** when you signed up, the page you signed up on, a one-way hash of your IP address (we never store the raw IP), and the text the page sent saying what you agreed to, if it sent one.

The list belongs to the list owner, and we process it for them: they can see it, remove people from it and export it to send emails with their own tools. **We never email anyone on a list:** no welcome email, no confirmation and no newsletter. The list owner gets a daily count of sign-ups, never who signed up. If you want to be removed from a list, or you've unsubscribed from its emails, contact the website owner: they can remove you in sendm8. There's no public way to remove yourself, because it would let anyone remove anyone and show who's on a list. If you can't reach the owner, contact us.

### When you use the dashboard

- **Your account:** your email address. If you sign in with GitHub or Google, also your name and profile picture from them, and which one you used. An account made by signing in with a one-time code we email you holds only the email address.
- **Sessions:** a session token, plus the IP address and user agent it was created from, so you can stay signed in securely.
- **Settings you give us:** notification email addresses, Discord/Slack/Telegram/webhook details, and your own Resend API key or Turnstile secret. Third-party secrets are encrypted at rest (AES-256-GCM).
- **Usage counters:** daily counts of submissions and emails, used to enforce fair-use limits.
- **How you heard about us:** if you choose to answer the one-off question in the dashboard, your answer and anything you add. You can skip it.
- **"Need more?":** if you open this question in the dashboard, that your account opened it (once a day at most) and the choices you pick. If you also write us a message there, we get that like any form submission.

### Zero-signup email endpoints

If a form posts to `sendm8.com/f/<your email>`, or a sign-up list to `sendm8.com/l/<your email>`, we store that address and email it to ask whether you want the submissions or the list. We send it **at most one of these emails a day**, and stop once you answer. If you choose "Not me", the form or list is disabled, its stored messages or sign-ups are deleted, and we won't email you about it again.

### Visiting sendm8.com

We use Cloudflare Web Analytics to count visits to sendm8.com: which pages are viewed, the referring site, country, and browser type. It sets no cookies and doesn't track you across sites.

### Abuse reports

If you report a form, we store your reason, any details you add, a hash of your IP address (to count distinct reporters), and your email address if you choose to give it.

### Error reports

If something breaks, in our servers or in your browser while you're on sendm8.com, we record the error message and technical details (where in the code it failed), the page path without any query string, and your browser name and version (for example "Firefox 130 on Linux"). Email addresses and tokens are removed first. We use this only to fix bugs.

## Who processes data for us

| Provider | What for |
|---|---|
| Cloudflare | Hosting, database (D1), file storage (R2), bot checks (Turnstile), AI spam checks (Workers AI), and visit counts on sendm8.com (Web Analytics) |
| Resend | Sending notification, digest, verification, sign-in code (or, for an address that's part of an account, a note on how to sign in), weekly spam-summary and daily list-summary emails, only ever to form and list owners |
| GitHub / Google | Signing in, if you choose GitHub or Google |
| Discord, Slack, Telegram, or any webhook URL | Only where a form owner connected them. Submissions are sent there on the owner's instruction. |
| Discord | Private alerts to m8team about the service: new accounts, forms and lists (names, with email addresses partly hidden), forms flagged for abuse, and errors. Never the contents of submissions or who signed up to a list. |

If a form owner uses their own Resend key, emails for their forms are sent through their Resend account.

## How long we keep things

- **Submissions and files:** until the form owner deletes them, deletes the form, or closes their account.
- **Zero-signup forms nobody confirmed:** deleted 30 days after the form was set up, with the messages and files waiting in them.
- **Sign-ups to a list:** until the list owner removes them, deletes the list, or closes their account. A list started at `sendm8.com/l/<email>` that nobody confirms is deleted 30 days after it was set up, with its sign-ups. If its owner chooses "Not me", its sign-ups are deleted straight away.
- **Submissions marked as spam:** deleted automatically after 30 days.
- **Unfinished bot checks:** deleted after 1 day.
- **Usage counters, and what you picked under "Need more?":** about 100 days.
- **Error reports:** deleted 30 days after the error was last seen.
- **Links in notification emails and webhooks** to download files expire after 7 days.
- **Sign-in codes, and the "Open your dashboard" button after you confirm a form:** they stop working after 10 minutes and are deleted within a day.

## Your rights

You can export your submissions (CSV or JSON) and delete submissions, forms and connected services from the dashboard at any time. List owners can export a list (CSV), remove people from it and delete it there too. To delete your account or exercise other rights (access, correction, deletion, objection), email hello@sendm8.com. If you're in the UK or EU you can also complain to your data protection authority.

## Cookies

We only set cookies needed to sign you in and keep you signed in: a session cookie, a copy of your session that lasts 5 minutes so pages load faster, and a marker that only says you're signed in, so our pages can show a link to the dashboard. Signing in with GitHub or Google sets a cookie for 5 minutes to protect that sign-in. After you confirm a form, the page sets a cookie for 10 minutes that ties its "Open your dashboard" button to your browser. There are no analytics or advertising cookies. Turnstile may set cookies needed for bot checks on the challenge and report pages.

## Changes

We'll post changes here and update the date above. For significant changes, we'll email signed-in users.
