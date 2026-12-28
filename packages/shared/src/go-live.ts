/**
 * What an owner needs to put a form they've confirmed on their website: a prompt for an AI tool or a
 * developer, and the plain HTML. Shown on the confirmed page (Worker) and in the form's inbox (dashboard)
 * until a message arrives from a real website. In English in every language: it's written for the tool.
 */

/** `endpoint` is the form's own address (`https://sendm8.com/f/<id>`), so it never gives away an email address. */
export const goLivePrompt = (endpoint: string) => {
  const origin = new URL(endpoint).origin;
  return `Connect the contact form on my website to sendm8, a free form backend, so messages reach my inbox.
Follow ${origin}/setup.md

- Use this address as the endpoint: ${endpoint}
  It's already set up and confirmed. It needs no API key, and it isn't a secret.
- If the form already sends to a ${origin}/f/ address, leave that as it is.
- If there's no contact form yet, add one with name, email and message that matches the site.
- Set the hidden _via field to "go-live".
- Publish the site, then remind me to send a message through the form on the live site.`;
};

export const goLiveHtml = (endpoint: string) => `<form action="${endpoint}" method="POST">
  <label>Name <input name="name" required></label>
  <label>Email <input name="email" type="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="_via" value="go-live">
  <button>Send</button>
</form>`;
