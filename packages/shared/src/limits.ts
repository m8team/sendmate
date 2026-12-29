export type Limits = {
  maxBodyBytes: number;
  maxFields: number;
  maxFieldNameLength: number;
  maxFieldValueBytes: number;
  maxFormsPerUser: number;
  maxChannelsPerForm: number;
  maxEmailAddressesPerUser: number;
  digestHourUtc: number;
  maxDeliveryAttempts: number;
  submissionsPerFormPerMonth: number;
  submissionsPerUnclaimedFormPerMonth: number;
  zeroSignupFormsPerIpPerDay: number;
  zeroSignupFormsPerHour: number;
  unconfirmedFormsPerInbox: number;
  sameTextForms: number;
  sameTextMinutes: number;
  newFormsPerDomainPerHour: number;
  confirmationEmailsPerInboxPerDay: number;
  bouncesPerDomainPerDay: number;
  signInCodesPerInboxPerDay: number;
  signInCodeRequestsPerIpPerDay: number;
  signInCodeEmailsPerDay: number;
  signInCodeMinutes: number;
  signInCodeAttempts: number;
  instantEmailsPerUserPerDay: number;
  systemEmailsPerDay: number;
  reservedAccountEmailsPerDay: number;
  burstPerIpPerFormPerMinute: number;
  burstPerFormPerMinute: number;
  spamRetentionDays: number;
  reportsToAutoFlag: number;
  maxFileBytes: number;
  maxUploadBytes: number;
  maxFilesPerSubmission: number;
  storagePerUserBytes: number;
  storagePerUnclaimedFormBytes: number;
  storageTotalBytes: number;
  fileLinkTtlDays: number;
  aiSpamChecksPerDay: number;
  databaseMaxBytes: number;
  queriesPerInvocation: number;
  submissionRetentionDays: number;
  pendingFormRetentionDays: number;
  subscribersPerList: number;
  subscribersPerUnclaimedList: number;
  subscribersPerUnconfirmedList: number;
  subscribersPerUser: number;
  listSurgeSignUps: number;
  listSurgeMinutes: number;
  opsAlertsPerTypePerDay: number;
  errorEventsPerDay: number;
  errorRetentionDays: number;
};

/**
 * Every tunable limit lives here so the worker, dashboard and marketing site agree.
 * Hosted defaults are sized for Cloudflare + Resend free tiers; self-hosters and a
 * future Resend Pro upgrade can raise them via worker env vars (see worker/src/config.ts).
 */
export const LIMITS: Limits = {
  /** Request body cap for submissions (bytes). Keeps parsing well under 10ms CPU. */
  maxBodyBytes: 64 * 1024,
  maxFields: 100,
  maxFieldNameLength: 100,
  maxFieldValueBytes: 10 * 1024,

  /** Forms are unlimited in spirit; this only stops scripted abuse. */
  maxFormsPerUser: 100,
  maxChannelsPerForm: 10,
  maxEmailAddressesPerUser: 10,

  /** Hour (UTC) daily digest emails go out. */
  digestHourUtc: 18,
  /** Delivery attempts before a channel is marked permanently failed. */
  maxDeliveryAttempts: 5,

  /** Stored submissions per form per calendar month (UTC). */
  submissionsPerFormPerMonth: 1_000,
  /** Stored submissions per zero-signup (unclaimed) form per month. */
  submissionsPerUnclaimedFormPerMonth: 100,
  /** New `/f/you@example.com` endpoints a single IP can create per day. */
  zeroSignupFormsPerIpPerDay: 5,
  /**
   * New no-account endpoints across the whole instance per clock hour (UTC); a busy hour has about 5.
   * The operator is warned at half of it; past it, new ones wait for the next hour and the operator is
   * alerted again. A flood (Dec 2026: ~940 in under an hour, from hundreds of Tor addresses) slips past
   * every per-IP and per-address limit.
   */
  zeroSignupFormsPerHour: 100,
  /**
   * No-account forms one inbox can have waiting for confirmation, counting every alias of it (+tags, and
   * dots in Gmail). Past this, no new endpoint opens for that inbox until one is confirmed or the owner
   * signs in, so nobody can be sent a pile of confirmation emails (as three people were in Dec 2026).
   */
  unconfirmedFormsPerInbox: 3,
  /**
   * When this many new `/f/you@example.com` endpoints, for different people, open with the same text within
   * sameTextMinutes, the message is held for the operator and its address isn't emailed; the ones before it go
   * out as usual (pipeline/same-text.ts). Keep the window short: AI builders write the same test message for
   * unrelated people, so a long one would hold theirs as sendm8 grows. 0 turns it off.
   */
  sameTextForms: 3,
  sameTextMinutes: 10,
  /**
   * Addresses at one email domain that can get a new no-account endpoint (form or list, test posts included)
   * within any hour; past it, new ones there are refused (pipeline/domain-forms.ts). Mail providers never
   * count, nor do addresses whose owner has since confirmed or signed in. By 29 Dec 2026, over about 500 no-account forms, no genuine company had opened more than 2 in an
   * hour, and scripts guessing a company's addresses had opened 9 to 11. 0 turns it off.
   */
  newFormsPerDomainPerHour: 3,
  /**
   * Confirmation emails (first ones, daily re-sends and reminders) one inbox gets per day (UTC), across
   * all its aliases. Each address already waits 24 hours between confirmations; this stops several
   * aliases of one inbox from each getting their own.
   */
  confirmationEmailsPerInboxPerDay: 3,
  /**
   * Hard bounces and spam complaints from one email domain in a UTC day after which no new no-account
   * endpoint (form or list, test posts included) opens for an address there until the next day. Any email
   * sendm8 sent to the domain counts, and big mail providers (gmail.com…) never do. Existing endpoints and
   * confirmed forms there carry on. A script on residential proxies opened 20 endpoints on two company
   * domains in 7 minutes (Dec 2026); 19 confirmations hard-bounced, and every per-IP limit let it through.
   * 0 turns it off.
   */
  bouncesPerDomainPerDay: 2,
  /**
   * Sign-in code emails one inbox gets per day (UTC), across all its aliases, counting the note sent instead
   * of a code to an address that belongs to an account. A count of its own, not the confirmations': asking
   * for codes mustn't use up the links that confirm a new form, nor the other way round. Past it, a request
   * sends nothing and the code sent before stops working, and the page says the same as ever. 0 turns
   * signing in with a code off.
   */
  signInCodesPerInboxPerDay: 5,
  /** Requests for a sign-in code one IP can make per day, whatever the address. Counted in D1, so it holds without rate-limit bindings. */
  signInCodeRequestsPerIpPerDay: 20,
  /**
   * Sign-in code emails (and notes to attached addresses) across the whole instance per day, so codes can't
   * use up the system email budget that confirmations and notifications need. Past it, requests get decoys
   * like any other request that sends nothing.
   */
  signInCodeEmailsPerDay: 300,
  /** How long a sign-in code works. */
  signInCodeMinutes: 10,
  /** Wrong tries a sign-in code allows. Then it stops working and a new one is needed. */
  signInCodeAttempts: 3,

  /** Instant notification emails per user per day via the sendm8 sender. Overflow goes to the digest. */
  instantEmailsPerUserPerDay: 10,
  /** Platform-wide system email budget per day (Resend free = 100). */
  systemEmailsPerDay: 100,
  /** Portion of the daily system budget reserved for verification/confirmation emails. */
  reservedAccountEmailsPerDay: 30,

  /** Burst limits (per Cloudflare location, approximate). */
  burstPerIpPerFormPerMinute: 10,
  burstPerFormPerMinute: 120,

  /** Days before submissions marked as spam are deleted. */
  spamRetentionDays: 30,

  /** Distinct reporters (within 7 days) that automatically flag a form for review. */
  reportsToAutoFlag: 3,

  // ── File uploads (only when an R2 bucket is bound) ──
  // Multipart bodies are parsed in the Worker, so sizes stay modest to fit the free plan's CPU budget.
  /** Largest single file. */
  maxFileBytes: 5 * 1024 * 1024,
  /** Largest multipart submission including files. */
  maxUploadBytes: 10 * 1024 * 1024,
  maxFilesPerSubmission: 5,
  /** Stored file bytes per account. */
  storagePerUserBytes: 250 * 1024 * 1024,
  /** Stored file bytes per unclaimed zero-signup form. */
  storagePerUnclaimedFormBytes: 25 * 1024 * 1024,
  /** Hard stop for the whole platform, safely under R2's 10 GB free tier. */
  storageTotalBytes: 9 * 1024 * 1024 * 1024,
  /** How long file links in notifications and webhooks stay valid. */
  fileLinkTtlDays: 7,

  /**
   * Platform-wide AI spam checks per day. A check costs about 12 neurons, so a full day uses about 7,000 of
   * Workers AI's 10,000 free ones. The busiest day so far ran 298 checks (Dec 2026).
   */
  aiSpamChecksPerDay: 600,

  // ── Platform ceilings (Cloudflare free plan; raise with LIMITS_JSON on Workers Paid) ──
  /** Largest D1 database: 500 MB free, 10 GB paid. Usage alerts and load shedding measure against this. */
  databaseMaxBytes: 500 * 1024 * 1024,
  /** D1 queries allowed in one Worker invocation (each batch statement counts): 50 free, 1,000 paid. */
  queriesPerInvocation: 50,
  /** Delete submissions (and their files) older than this many days. 0 keeps them until the owner deletes them. */
  submissionRetentionDays: 0,
  /**
   * Delete no-account forms still waiting for their owner to confirm after this many days, with their stored
   * messages and files. Owners who confirm do so within minutes. 0 keeps them.
   */
  pendingFormRetentionDays: 30,

  // ── Lists (/l/): sign-ups are stored, never emailed ──
  // A subscriber row is about 0.5 KB with its indexes (2.5 KB at most, with every field at its cap), so an
  // account's lists at their cap take about 12 MB of D1's 500 MB, and every list sign-up is one row written.
  /** People on one list in an account. Past it, new sign-ups are refused; people already on it still get their place. */
  subscribersPerList: 10_000,
  /** People on one list that isn't in an account yet. Signing in lifts it to subscribersPerList. */
  subscribersPerUnclaimedList: 1_000,
  /**
   * Sign-ups a no-account list takes before its owner confirms it. Nobody has vouched for such a list, and a
   * script can open them for addresses it doesn't own, so this bounds what one can store meanwhile.
   */
  subscribersPerUnconfirmedList: 100,
  /** People across all of one account's lists. */
  subscribersPerUser: 25_000,
  /**
   * A list that takes this many new sign-ups within listSurgeMinutes is reported to the operator (a Discord
   * alert, nothing is refused): a launch looks like that, and so does a script filling the list. Checked once
   * every listSurgeSignUps sign-ups, so it costs nothing in between. 0 turns it off.
   */
  listSurgeSignUps: 100,
  listSurgeMinutes: 60,

  // ── Operator alerts and error tracking (ALERT_WEBHOOK_URL, /app/admin) ──
  /** Alerts of one kind (sign-ups, new forms, held submissions…) posted per day. The rest are muted until tomorrow (UTC). */
  opsAlertsPerTypePerDay: 50,
  /** Error events recorded per day across the Worker and browsers. Beyond this they're only logged, to protect D1 writes. */
  errorEventsPerDay: 500,
  /** Error groups not seen for this many days are deleted. */
  errorRetentionDays: 30,
};

/**
 * LIMITS with a deployment's LIMITS_JSON overrides applied. Only known keys with finite numbers count, so a
 * typo can't loosen anything by accident. Throws on invalid JSON; callers decide whether to fall back.
 */
export function limitsWithOverrides(raw: string | null | undefined): Limits {
  if (!raw?.trim()) return LIMITS;
  const overrides = JSON.parse(raw) as Partial<Record<keyof Limits, unknown>>;
  const merged: Limits = { ...LIMITS };
  for (const key of Object.keys(LIMITS) as (keyof Limits)[]) {
    const value = overrides[key];
    if (typeof value === "number" && Number.isFinite(value)) merged[key] = value;
  }
  return merged;
}
