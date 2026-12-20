---
name: contact-form
description: Add a working contact form (or any HTML form that should email its owner) to a website using sendm8, a free form backend that needs no server code, account or API key. Use when the user asks for a contact form, an enquiry or quote form, a waitlist or newsletter sign-up on a static or frontend-only site, or when an existing form's submit handler doesn't actually send anything.
---

# Add a contact form with sendm8

sendm8 receives form posts and emails them to the site owner. The form posts straight from the browser to `https://sendm8.com/f/OWNER_EMAIL`, so there's nothing to deploy and no secret to store.

For a waitlist or a newsletter sign-up, follow "Waitlists and newsletter sign-ups" at the end instead.

## Before writing code

1. Ask the user which email address should receive the messages, unless they've already said. Never invent one, and never use the visitor's address: the address in the URL is the owner's, and sendm8 only ever emails that owner.
2. Find the existing form, if there is one. Keep its design, fields and copy. Most of the fix is the `action`, the `name` attributes and the submit handler.

## The form

Plain HTML (works with no JavaScript):

```html
<form action="https://sendm8.com/f/OWNER_EMAIL" method="POST">
  <label>Name <input name="name" required></label>
  <label>Email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="claude-plugin">
  <button type="submit">Send</button>
</form>
```

Rules:
- Every field needs a `name`. Browsers don't send unnamed fields.
- Name the visitor's address field `email` so the owner can reply straight to them.
- Keep the `_gotcha` honeypot. Bots fill it; people never see it.
- Optional: `<input type="hidden" name="_next" value="https://the-site/thanks">` sends visitors to the site's own thank-you page after a plain post.

## In React, Next.js, Vue, Svelte or an AI-built app

Post with `fetch` so the visitor stays on the page. Send `FormData`, ask for JSON, and don't set `Content-Type`:

```ts
const res = await fetch("https://sendm8.com/f/OWNER_EMAIL", {
  method: "POST",
  body: new FormData(form),
  headers: { Accept: "application/json" },
});
const result = await res.json();
// Success: { ok: true, id }. Failure: { ok: false, error: { code, message } }.
// error.message is a plain sentence that can be shown to the visitor as it is.
```

Disable the button while sending, replace the form with a thank-you message when `result.ok` is true, and show `result.error.message` otherwise. In Next.js the component needs `"use client"`. For React there's also `@sendm8/react` (same API as `@formspree/react`).

Don't add a server route, Supabase or Edge function, Resend, or any secret for this. If the site sets a Content-Security-Policy, add `https://sendm8.com` to `connect-src`.

## After the code

Send one test submission to the endpoint (a POST with `Accept: application/json`, `"_test": 1`, the owner's address in `email`, a short message saying it's a setup test, and the site's domain in `_site`, like `yourstudio.com`, so the confirmation email can say which site it's for). That sets the form up and sends the owner the confirmation email, without leaving a test message in their inbox. Check `outcome` in the response: for a new endpoint it should be `"waiting"`. If it's `"refused"`, `"held"` or `"spam"`, `message` says why and nothing was set up: fix it and test again. Keep the `status_url` from the response.

Then end your reply with this step, in plain words, because nothing is delivered until the owner does it and it's easy to miss:

> Check OWNER_EMAIL for an email from sendm8 titled "Confirm form submissions" (look in spam too). Click "Confirm and deliver", then "Yes, deliver them". Anything sent through the form before then will arrive straight after.

To find out whether they've confirmed, `GET` the `status_url` rather than sending another test. It answers with JSON:

```json
{ "status": "pending", "confirmation_sent_at": "2026-12-20T15:02:11.000Z", "can_resend_at": "2026-12-21T15:02:11.000Z", "confirmation_bounced": false }
```

`status` is `"active"` once they've confirmed, and `"declined"` if they chose "Not me". While it's `"pending"`, remind them to click the link in their inbox, then check again. If `confirmation_bounced` is `true`, the email couldn't be delivered: ask the user to check the address, and if it was wrong, use the right one in the form and send the test again. The link works for this form only, for 7 days.

Also tell the user:
- Signing in at https://sendm8.com/app with the same address gives a dashboard, spam folder, CSV export, and delivery to Discord, Slack, Telegram or webhooks. It's optional.
- Limits are at https://sendm8.com/pricing/.

For anything else (file uploads, redirects, webhooks), the `sendm8` MCP server's `get_docs` tool or https://sendm8.com/llms.txt has the details.

## Waitlists and newsletter sign-ups

A sign-up list stores the addresses people give it. Post to `https://sendm8.com/l/OWNER_EMAIL` instead of `/f/`. OWNER_EMAIL is the site owner's own address, as for a form: it owns the list and is the only address sendm8 emails about it. sendm8 never emails anyone on a list: no welcome email, no double opt-in, no unsubscribe confirmation. Never tell the user it will. The owner exports the list as CSV and writes to people with their own email tool, which also handles unsubscribes.

```html
<form action="https://sendm8.com/l/OWNER_EMAIL" method="POST">
  <label>Email <input name="email" type="email" required></label>
  <label>
    <input type="checkbox" name="_consent" value="Send me product news. I can unsubscribe at any time." required>
    Send me product news. I can unsubscribe at any time.
  </label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button type="submit">Join the waitlist</button>
</form>
```

- `email` is the only required field. `name` and up to 10 other fields are kept too.
- `_consent` is the text the person agreed to. sendm8 keeps it with the time and the page as the consent record. Keep it for a newsletter; a waitlist can drop it.
- With `fetch` and `Accept: application/json`, success is `{ "ok": true, "position": 1204, "count": 1204 }`, so the page can say "You're number 1,204". `GET https://sendm8.com/l/OWNER_EMAIL/count` returns `{ "ok": true, "count": 1204 }` once the owner has confirmed the list.
- The `sendm8` MCP server's `get_list_snippet` tool returns this form with the fetch handling already written.

After the code, send one test sign-up with `Accept: application/json`, the owner's address in `email` and the site's domain in `_site`. Then end your reply with this step:

> Check OWNER_EMAIL for an email from sendm8 titled "Confirm your sign-up list" (look in spam too). Click "Confirm the list", then "Yes, it's mine". To see, remove or export the people on your list, sign in at https://sendm8.com/app with the same address.

There's no public "remove me" link. People who want to be removed ask the owner, who removes them in the dashboard. Details: https://sendm8.com/docs/lists.md
