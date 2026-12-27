/**
 * Renders every owner email in the given languages to a folder, with an index page linking them, for
 * checking translations by eye:
 *
 *   npx tsx worker/scripts/email-preview.mts <out-dir> [locale ...]
 *
 * With no locales, writes all of them.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALES, isLocale, messagesFor, type Locale } from "@sendm8/shared/i18n";
import { accountLimitWarningEmail, digestEmail, limitWarningEmail, notificationEmail, spamSummaryEmail, zeroSignupConfirmEmail, zeroSignupReminderEmail } from "../src/email/templates.ts";

const [out, ...asked] = process.argv.slice(2);
if (!out) throw new Error("Usage: email-preview.mts <out-dir> [locale ...]");
const locales: Locale[] = asked.length ? asked.filter(isLocale) : [...LOCALES];

const at = Date.UTC(2026, 11, 8, 9, 14);
const app = "https://sendm8.com";
const languageUrl = `${app}/language/b3duZXJAZXhhbXBsZS5jb20.0123456789abcdef0123456789abcdef`;

function samples(locale: Locale) {
  return {
    confirm: zeroSignupConfirmEmail({ email: "owner@example.com", site: "shop.example.com", waiting: 3, confirmUrl: `${app}/confirm/x`, formEndpoint: `${app}/f/k3x9q2m7ab`, locale, languageUrl }),
    reminder: zeroSignupReminderEmail({ email: "owner@example.com", site: "shop.example.com", waiting: 5, confirmUrl: `${app}/confirm/x`, firstSentAt: at - 3 * 86_400_000, locale, languageUrl }),
    notification: notificationEmail({
      formName: "Form for owner@example.com",
      unnamed: { site: "shop.example.com" },
      replyTo: "marta@example.com",
      data: { name: "Marta Oyelaran", email: "marta@example.com", message: "Hello! Are you open on Saturday?" },
      submittedAt: at,
      referrer: "shop.example.com/contact",
      submissionUrl: `${app}/app/forms/k3x9q2m7ab`,
      settingsUrl: `${app}/app/settings`,
      reportUrl: `${app}/report/k3x9q2m7ab`,
      unclaimedEmail: "owner@example.com",
      locale,
      languageUrl,
    }),
    "limit-80": limitWarningEmail({ email: "owner@example.com", site: "shop.example.com", used: 40, limit: 50, level: 80, accountLimit: 1000, instantPerDay: 10, digestHourUtc: 17, signInUrl: `${app}/login`, locale, languageUrl, needMoreAddress: "hello@sendm8.com" }),
    "limit-100": limitWarningEmail({ email: "owner@example.com", site: null, used: 50, limit: 50, level: 100, accountLimit: 1000, instantPerDay: 10, digestHourUtc: 17, signInUrl: `${app}/login`, locale, languageUrl, needMoreAddress: "hello@sendm8.com" }),
    "limit-account": accountLimitWarningEmail({ forms: [{ name: "Contact", used: 912 }, { name: "Raffle", used: 840 }], limit: 1000, spamUrl: `${app}/app/forms/x?folder=spam`, locale, needMoreAddress: "hello@sendm8.com" }),
    spam: spamSummaryEmail({ forms: [{ name: "Contact", spam: 7, borderline: 2, url: `${app}/app/forms/x` }], claimed: false, signInUrl: `${app}/login`, retentionDays: 30, locale, languageUrl }),
    "spam-one": spamSummaryEmail({ forms: [{ name: "Contact", spam: 1, borderline: 0, url: `${app}/app/forms/x` }], claimed: false, signInUrl: `${app}/login`, retentionDays: 30, locale, languageUrl }),
    digest: digestEmail({
      groups: [{ formName: "Contact", total: 12, submissions: [1, 2, 3].map((i) => ({ data: { name: `Visitor ${i}`, message: "Do you ship abroad?" }, submittedAt: at - i * 3_600_000, url: `${app}/app/forms/x` })) }],
      settingsUrl: `${app}/app/settings`,
      locale,
      languageUrl,
    }),
  };
}

const rows: string[] = [];
for (const locale of locales) {
  mkdirSync(join(out, locale), { recursive: true });
  const links: string[] = [];
  for (const [name, email] of Object.entries(samples(locale))) {
    writeFileSync(join(out, locale, `${name}.html`), email.html);
    writeFileSync(join(out, locale, `${name}.txt`), `Subject: ${email.subject}\n\n${email.text}`);
    links.push(`<a href="${locale}/${name}.html" title="${email.subject.replace(/"/g, "&quot;")}">${name}</a> <a href="${locale}/${name}.txt">txt</a>`);
  }
  rows.push(`<tr><th>${messagesFor(locale).languageName}</th><td>${links.join(" · ")}</td></tr>`);
}
writeFileSync(join(out, "index.html"), `<!doctype html><meta charset="utf-8"><title>Email previews</title><style>body{font:14px system-ui;margin:2rem}th{text-align:left;padding-right:1rem}td{padding:4px 0}</style><table>${rows.join("")}</table>`);
console.log(`Wrote ${locales.length} languages to ${out}`);
