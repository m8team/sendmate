---
name: waitlist
description: Add a working waitlist, early-access or newsletter sign-up form to a website using sendm8 sign-up lists, which keep the addresses people sign up with and never email them. No server code, database, account or API key. Use when the user asks for a waitlist, "notify me when we launch", early-access or newsletter sign-up box, or when an existing sign-up form doesn't actually store anything. Not for contact forms: use the contact-form skill for those.
---

# Add a waitlist with sendm8

A sendm8 sign-up list keeps the email addresses people give it, each with a place on the list. The sign-up form posts straight from the browser to `https://sendm8.com/l/OWNER_EMAIL`, so there's nothing to deploy, no database table and no secret to store.

sendm8 never emails anyone on a list: no welcome email, no double opt-in, no unsubscribe confirmation and no newsletter. Never tell the user it will, and don't build a confirmation step around it. The owner exports the list as CSV and writes to people from their own email tool (Buttondown, Mailchimp, Resend or similar), which also handles unsubscribes.

## Before writing code

1. Ask the user for their own email address, unless they've already said. It owns the list, and it's the only address sendm8 emails about it: one confirmation link, then a daily count of sign-ups. Never invent one, and never use a visitor's address.
2. If the user already has a sendm8 account, they can make the list in the dashboard instead (https://sendm8.com/app/lists, **New list**) and give you its id, like `w8t4n6p2cd`. Then use `https://sendm8.com/l/LIST_ID`: it takes sign-ups straight away, with no confirmation step.
3. Find the existing sign-up form, if there is one. Keep its design and copy. Most of the fix is the `action`, the `name` attributes and the submit handler.

## The sign-up form

Plain HTML (works with no JavaScript):

```html
<form action="https://sendm8.com/l/OWNER_EMAIL" method="POST">
  <label>Email <input name="email" type="email" required></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button type="submit">Join the waitlist</button>
</form>
```

Rules:
- `email` is the only required field, and it must be named `email` (any case). Add `name` and up to 10 other fields if the user wants them: each becomes a column in the export.
- Keep the `_gotcha` honeypot: bots fill it, people never see it.
- For a newsletter, add a required checkbox that sends what the person agrees to as `_consent`. sendm8 keeps it, with the time and the page, as the consent record:

```html
<label>
  <input type="checkbox" name="_consent" value="Send me product news. I can unsubscribe at any time." required>
  Send me product news. I can unsubscribe at any time.
</label>
```

- After a plain post, people land on sendm8's thank-you page, which shows their place on the list. `<input type="hidden" name="_next" value="https://the-site/thanks">` sends them to the site's own page instead; it must be on the same site as the form.

## In React, Next.js, Vue, Svelte or an AI-built app

Post with `fetch` so the person stays on the page. Send `FormData`, ask for JSON, and don't set `Content-Type`:

```ts
const res = await fetch("https://sendm8.com/l/OWNER_EMAIL", {
  method: "POST",
  body: new FormData(form),
  headers: { Accept: "application/json" },
});
const result = await res.json();
// Success: { ok: true, position, count }. position is their place on the list, from 1.
// Failure: { ok: false, error: { code, message } }. error.message can be shown as it is.
```

Disable the button while sending. When `result.ok` is true, replace the form with a message such as `You're number ${result.position.toLocaleString()} on the waitlist.` Someone already on the list gets their first place back, so the same message works. Otherwise show `result.error.message`. In Next.js the component needs `"use client"`.

To show how many have signed up, `GET https://sendm8.com/l/OWNER_EMAIL/count` returns `{ "ok": true, "count": 1204 }`. Any site can read it, and it's cached for 60 seconds. Until the owner confirms a new list it answers 404, so only show the number when `ok` is true.

Don't add a server route, database table, serverless or Edge function, or email-sending code for this. If the site sets a Content-Security-Policy, add `https://sendm8.com` to `connect-src` (and to `form-action` for a plain post).

## After the code

If you used `/l/LIST_ID` from the dashboard, check the form with a test sign-up: a POST with `Accept: application/json`, `"_test": 1` and the owner's address in `email`. It's checked like a real one, nobody is added, and the answer has `"test": true`. That's all: the list is already live.

If you used `/l/OWNER_EMAIL`, the list doesn't exist until its first real sign-up, and a `_test` sign-up never creates it. Send one real sign-up: a POST with `Accept: application/json`, the owner's own address in `email`, and the site's domain in `_site` (like `yourstudio.com`), so the confirmation email can say which site the list is for. The response should have `"ok": true`, `"position": 1` and `"pending": "confirmation"`. If it has `"ok": false`, `error.message` says why: fix it and try again. Keep the `status_url` from the response. The owner stays on the list as number 1 and can remove themselves later.

Then end your reply with this step, in plain words, because the list isn't live until the owner does it:

> Check OWNER_EMAIL for an email from sendm8 titled "Confirm your sign-up list" (look in spam too). Click "Confirm the list", then "Yes, it's mine". Sign-ups are kept while you wait, up to 100.

To find out whether they've confirmed, `GET` the `status_url` rather than signing up again. `status` is `"pending"` until they confirm, then `"active"`, or `"declined"` if they said the list isn't theirs (which deletes its sign-ups). If `confirmation_bounced` is `true`, the address can't receive mail: ask the user for the right one.

If you read the owner's inbox yourself (an agent mailbox), don't click the link for them: tell your human about it, with the link, and let them confirm.

Also tell the user:
- sendm8 never emails the people on the list. To write to them, they sign in at https://sendm8.com/app with the same address, export the list as CSV, and import it into the tool they send with.
- There's no public "remove me" link. When someone asks to be removed, the owner removes them in the dashboard.
- On days people sign up, the owner gets one email with the count. Limits are at https://sendm8.com/pricing/.

The `sendm8` MCP server's `get_list_snippet` tool returns this sign-up form with the fetch handling already written. For anything else (spam protection, error codes, what the list keeps), its `get_docs` tool has the list sections (`lists`, `list-responses`, `list-fields`, `list-people`, `list-limits`), or read https://sendm8.com/docs/lists.md.
