import { DELIVERY_TIMEOUT_MS, retryDelaysMinutes } from '@sendm8/shared';
import { LIMITS } from './limits';

/**
 * Every number, limit and quota on the site lives here.
 * Change it once, and the marketing pages, docs and dashboard all follow.
 */

export const site = {
  name: 'sendm8',
  domain: 'sendm8.com',
  url: 'https://sendm8.com',
  endpointBase: 'https://sendm8.com/f/',
  tagline: "Your form's got mail.",
  description:
    'sendm8 sends any HTML form’s submissions to your email, Discord, Slack, Telegram or webhook. One line of HTML, no signup, free and open source.',
  repo: 'https://github.com/m8team/sendmate',
  repoShort: 'github.com/m8team/sendmate',
  deployUrl: 'https://deploy.workers.cloudflare.com/?url=https://github.com/m8team/sendmate',
  license: 'AGPL-3.0',
  /**
   * Where the Sponsor links go. Empty hides them. Restore 'https://github.com/sponsors/m8team' once that GitHub
   * Sponsors profile exists: until then the link only redirects to the organisation page.
   */
  sponsorUrl: '',
  abuseEmail: 'abuse@sendm8.com',
  helloEmail: 'hello@sendm8.com',
  /**
   * Cloudflare Web Analytics site token (public: it ships in every page). Cookieless, no banner needed.
   * Empty turns analytics off, which is the right default for self-hosted copies.
   */
  cfAnalyticsToken: '',
  /**
   * Bing Webmaster Tools ownership check for sendm8.com (public: it ships in every page's <head>).
   * Bing re-checks it, so removing it unverifies the site. Empty it in a self-hosted copy.
   */
  bingSiteVerification: '2136517A12147D80BD40B1B46A038677',
  /**
   * Where the dashboard's "Send feedback" (bug reports and feature requests) and "Need more?" (beside a
   * limit) post: a form on this same instance. The dashboard only offers them when this form is on the site
   * it's served from, so a self-hosted copy that keeps sendm8.com's form shows neither. Empty turns both
   * off; in a self-hosted copy, put one of your own forms here to get your users' feedback.
   */
  feedbackEndpoint: 'https://sendm8.com/f/eacs349h4v',
} as const;

const MB = 1024 * 1024;

/** 90 → "90m", 120 → "2h". */
const shortMinutes = (m: number) => (m >= 60 && m % 60 === 0 ? `${m / 60}h` : `${m}m`);

/**
 * Marketing copy quotes these, so they come straight from the limits the Worker enforces
 * (packages/shared/src/limits.ts). Never hard-code a number here that the backend also knows.
 */
export const limits = {
  /** Instant notification emails per account per day through sendm8's shared sender. The rest go in the daily digest. */
  emailsPerDay: LIMITS.instantEmailsPerUserPerDay,
  /** Stored submissions per form, per calendar month (hosted). */
  submissionsPerFormPerMonth: LIMITS.submissionsPerFormPerMonth,
  /** The same for a form with no account (an email endpoint nobody has signed in to claim). */
  submissionsPerUnclaimedForm: LIMITS.submissionsPerUnclaimedFormPerMonth,
  /** Forms per account. */
  forms: LIMITS.maxFormsPerUser,
  /** Discord / Slack / Telegram / webhook deliveries. Infinity renders as "Unlimited". */
  channelDeliveries: Infinity,
  /** Max size of a single uploaded file, in MB. */
  fileUploadMb: LIMITS.maxFileBytes / MB,
  /** Max total upload size per submission, in MB. */
  submissionUploadMb: LIMITS.maxUploadBytes / MB,
  /** Max fields in one submission. */
  fieldsPerSubmission: LIMITS.maxFields,
  /** Max request body when no files are attached, in KB. */
  bodyKb: LIMITS.maxBodyBytes / 1024,
  /** Burst rate limit: submissions per IP, per form, per minute. */
  ratePerIpPerMinute: LIMITS.burstPerIpPerFormPerMinute,
  /** Burst rate limit: submissions per form, per minute. */
  ratePerFormPerMinute: LIMITS.burstPerFormPerMinute,
  /** Days before submissions marked as spam are auto-deleted. */
  spamRetentionDays: LIMITS.spamRetentionDays,
  /** Zero-signup: confirmation emails per address, per this many hours (worker/src/pipeline/zero-signup.ts). */
  confirmationCooldownHours: 24,
  /** Zero-signup: confirmation emails per inbox per day, counting every spelling of the address (+tags, dots in Gmail). */
  confirmationsPerInboxPerDay: LIMITS.confirmationEmailsPerInboxPerDay,
  /** Zero-signup: forms one inbox can have waiting for confirmation before no new ones open for it. */
  unconfirmedFormsPerInbox: LIMITS.unconfirmedFormsPerInbox,
  /** Zero-signup: hard bounces and complaints from one email domain in a UTC day before no new endpoints open there until tomorrow. 0 is off. */
  bouncesPerDomainPerDay: LIMITS.bouncesPerDomainPerDay,
  newFormsPerDomainPerHour: LIMITS.newFormsPerDomainPerHour,
  /** Time the daily digest goes out (24h, UTC). */
  digestHourUtc: LIMITS.digestHourUtc,
  /** Lists (/l/): people on one list in an account. */
  subscribersPerList: LIMITS.subscribersPerList,
  /** Lists: people on a no-account list its owner has confirmed. Signing in lifts it to subscribersPerList. */
  subscribersPerUnclaimedList: LIMITS.subscribersPerUnclaimedList,
  /** Lists: sign-ups a no-account list keeps while it waits for its owner to confirm. */
  subscribersPerUnconfirmedList: LIMITS.subscribersPerUnconfirmedList,
  /** Lists: people across all of one account's lists. */
  subscribersPerUser: LIMITS.subscribersPerUser,
  /** Days a no-account form or list nobody confirms is kept before it's deleted. */
  pendingFormRetentionDays: LIMITS.pendingFormRetentionDays,
  /** Webhook request timeout, seconds (packages/shared/src/delivery.ts). */
  webhookTimeoutSeconds: DELIVERY_TIMEOUT_MS / 1000,
  /** Resend's own free plan, quoted on BYOK copy. Theirs, not ours: check it now and then. */
  resendFreeEmailsPerMonth: 3000,
  /** The wait before each automatic retry of a failed delivery, like "1m" or "2h" (packages/shared/src/delivery.ts). */
  retrySchedule: retryDelaysMinutes(LIMITS.maxDeliveryAttempts).map(shortMinutes),
} as const;

export const fmt = {
  n: (value: number) => (Number.isFinite(value) ? value.toLocaleString('en-GB') : 'Unlimited'),
  qty: (value: number) => (Number.isFinite(value) ? value.toLocaleString('en-GB') : '∞'),
};

export const nav = {
  marketing: [
    { href: '/docs/', label: 'Docs' },
    { href: '/waitlist-form/', label: 'Lists' },
    { href: '/pricing/', label: 'Pricing' },
    { href: '/changelog/', label: 'Changelog' },
    { href: '/formspree-alternative/', label: 'Compare' },
    { href: site.repo, label: 'GitHub', external: true },
  ],
  app: [
    { href: '/app', label: 'Forms', key: 'forms' },
    { href: '/app/account/email', label: 'Settings', key: 'email' },
  ],
} as const;

/**
 * Where "Get an endpoint" goes for someone who isn't signed in: the home page's line, where typing an email
 * makes an endpoint with no account. The dashboard's onboarding would only send them to sign-in.
 */
export const endpointHref = '/#endpoint';

/** Frameworks offered in the setup code tabs. */
export const frameworks = ['HTML', 'React', 'Vue', 'Astro', 'Next.js'] as const;
