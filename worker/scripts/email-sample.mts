/**
 * Writes web/public/emails/new-submission.html, the sample shown at sendm8.com/emails/, from the real
 * notification template, so the showcase can't drift from what owners get. Run after changing
 * worker/src/email/templates.ts:
 *
 *   npx tsx worker/scripts/email-sample.mts
 *
 * The data is the first "Studio contact" submission in web/src/mocks, which the page itself describes.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { notificationEmail } from "../src/email/templates.ts";

const email = notificationEmail({
  formName: "Studio contact",
  data: {
    name: "Marta Oyelaran",
    email: "marta@fieldnotes.coffee",
    budget: "£8–15k",
    message:
      "Hi Robin, we’re a small coffee roaster in Leeds opening a second site in March. We need a site that isn’t a Shopify template, with a menu we can update ourselves. Are you taking projects for early next year?",
  },
  replyTo: "marta@fieldnotes.coffee",
  submittedAt: Date.UTC(2026, 10, 3, 9, 41),
  referrer: "achterberg.studio/contact",
  submissionUrl: "https://sendm8.com/app/forms/k3x9q2m7ab",
  settingsUrl: "https://sendm8.com/app/settings",
  reportUrl: "https://sendm8.com/report/k3x9q2m7ab",
});

const out = fileURLToPath(new URL("../../web/public/emails/new-submission.html", import.meta.url));
writeFileSync(out, email.html);
console.log(`Wrote ${out}`);
