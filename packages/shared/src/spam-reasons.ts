/**
 * Every reason the Worker can give for a submission's spam score or hold, stored in its `spamReasons`. Some
 * carry a detail after a colon, such as `links:3` or `bot_lead:company+name`. The Worker's reasons are typed
 * by this list, so a new one doesn't compile until it's here, and then the dashboard's tests fail until
 * spamReasonLabel (web/src/lib/api/adapters.ts) words it in every language.
 */
export const SPAM_REASON_CODES = [
  "ai",
  "bot_lead",
  "bot_sender",
  "bot_sign",
  "card_details",
  "disposable_email",
  "form_flagged",
  "generated_company",
  "gibberish",
  "honeypot",
  "leadgen_sender",
  "links",
  "marketplace_phish",
  "markup_links",
  "no_browser",
  "phishing_lure",
  "phrases",
  "placeholder_phone",
  "same_text",
  "sensitive_field",
  "url_only_message",
  "wallet_address",
] as const;

export type SpamReasonCode = (typeof SPAM_REASON_CODES)[number];
export type SpamReason = SpamReasonCode | `${SpamReasonCode}:${string}`;
