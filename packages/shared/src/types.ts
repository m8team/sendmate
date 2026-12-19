import type { Locale } from "./i18n/locales";
import type { Limits } from "./limits";

export type FormStatus = "active" | "paused" | "pending_confirmation" | "disabled";

export type SubmissionStatus = "ok" | "spam" | "held" | "pending_challenge";

export type FieldValue = string | string[];

export interface FormSettings {
  /** Honeypot field name. `_gotcha` and `_honeypot` are always honoured too. Send null to clear. */
  honeypotField?: string | null;
  /** Instant notifications, digest only, or none. */
  notifyMode?: "instant" | "digest" | "off";
  /** Reject submissions with no Origin/Referer when allowed origins are set. Defaults to true. */
  strictOrigin?: boolean;
  /**
   * When browser (non-AJAX) submissions must pass a Turnstile check on sendm8.com first.
   * Defaults to "suspicious". Ignored when the form uses its own Turnstile secret.
   */
  challenge?: "off" | "suspicious" | "always";
  /** Ask Workers AI to double-check submissions that passed the heuristics. On for forms created from now on. */
  aiSpamScoring?: boolean;
  /**
   * The language emails to the owner are written in, while the form isn't in an account. Detected from its
   * first real submission (see i18n/detect.ts); the owner can change it from the confirm page.
   */
  locale?: Locale;
}

export interface SubmissionMeta {
  ipHash: string | null;
  country: string | null;
  userAgent: string | null;
  referrer: string | null;
  /** Special underscore fields submitted with the form (_subject, _replyto, _cc…). */
  special: Record<string, string>;
  spamReasons: string[];
  /** Field names of uploaded files that were ignored (uploads arrive in a later milestone). */
  droppedFiles?: string[];
  /** Uploaded files stored in R2. */
  files?: StoredFile[];
  /** Storage counter the files were charged to (e.g. "user:abc"), so deletes release the right one. */
  storageScope?: string;
  /** Where to send the visitor after passing a challenge. */
  next?: string;
}

/**
 * sent: delivered (instantly, or later in a digest when `viaDigest`)
 * digest: waiting for the next digest email
 * failed: will retry until attempts run out
 * skipped: permanently not delivered (e.g. unverified recipient)
 */
export type DeliveryStatus = "sent" | "failed" | "digest" | "skipped";

export interface Delivery {
  channelId: string;
  status: DeliveryStatus;
  attempts: number;
  error?: string;
  viaDigest?: boolean;
  at: number;
}

export interface ApiError {
  error: { code: string; message: string };
}

export interface SubmitSuccess {
  ok: true;
  id: string;
  next?: string;
  /** Set while the form waits for its owner to confirm: the submission is stored but not yet delivered. */
  pending?: "confirmation";
  /** Plain-English explanation to go with `pending`. */
  message?: string;
}

/** A problem with one submitted field, e.g. an `email` that isn't an email address. */
export interface SubmitFieldError {
  field: string;
  code: string;
  message: string;
}

export interface SubmitFailure {
  ok: false;
  /** What went wrong, in one message. When fields were at fault, it sums up `errors`. */
  error: { code: string; message: string };
  /** Per-field problems, shaped like Formspree's `errors` so its clients can show them by field. */
  errors?: SubmitFieldError[];
}

// ── Dashboard API ───────────────────────────────────────────────────────────

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

export interface FormDto {
  id: string;
  name: string;
  status: FormStatus;
  /** The URL to put in a form's `action`. */
  endpoint: string;
  allowedOrigins: string[];
  redirectUrl: string | null;
  settings: FormSettings;
  flaggedReason: string | null;
  /** Whether the form verifies its own Turnstile widget. */
  turnstileConfigured: boolean;
  /** `/f/you@example.com` style endpoint, for forms that started as zero-signup. */
  emailEndpoint: string | null;
  createdAt: number;
  submissionsThisMonth: number;
  monthlyLimit: number;
  lastSubmissionAt: number | null;
  /** Folder counts. Only included on `GET /api/forms/:id`. */
  counts?: FolderCounts;
}

export interface FolderCounts {
  inbox: number;
  spam: number;
  /** Submissions our filters moved to spam in the last 7 days (not ones the owner marked). Missing from older Workers. */
  spamThisWeek?: number;
  held: number;
  starred: number;
  total: number;
}

export interface SubmissionDto {
  id: string;
  formId: string;
  data: Record<string, FieldValue>;
  status: SubmissionStatus;
  spamScore: number;
  starred: boolean;
  createdAt: number;
  country: string | null;
  referrer: string | null;
  userAgent: string | null;
  special: Record<string, string>;
  spamReasons: string[];
  droppedFiles: string[];
  /** Uploaded files. `url` is an authenticated download link (same-origin, session cookie). */
  files: SubmissionFileDto[];
  deliveries: Delivery[];
  /** When failed deliveries will next be retried automatically (epoch ms), if any. */
  retryAt: number | null;
}

export interface StoredFile {
  id: string;
  field: string;
  name: string;
  size: number;
  type: string;
  /** R2 object key. */
  key: string;
}

export interface SubmissionFileDto {
  id: string;
  field: string;
  name: string;
  size: number;
  type: string;
  url: string;
}

/** `inbox` = ok submissions. */
export type SubmissionFilter = "inbox" | "spam" | "held" | "starred" | "all";

export type BulkAction = "delete" | "spam" | "not_spam" | "star" | "unstar";

export interface DailyStat {
  day: string;
  submissions: number;
}

/** Answers to "How did you hear about sendm8?", asked once in the dashboard. */
export const HEARD_FROM_SOURCES = ["search", "ai_assistant", "ai_builder", "github", "social", "friend", "article", "other"] as const;
export type HeardFrom = (typeof HEARD_FROM_SOURCES)[number];

export interface MeDto {
  user: { id: string; name: string; email: string; image: string | null };
  /** Effective limits for this deployment (defaults plus any LIMITS_JSON overrides). */
  limits: Limits;
  /** Their answer, "skipped", or null when they haven't been asked yet. */
  heardFrom: HeardFrom | "skipped" | null;
  /** Whether /app/admin is theirs. Here rather than probed, since ad blockers block /api/admin/… requests. */
  isAdmin: boolean;
  /** The dashboard's language, which their emails follow too. Null until the dashboard first saves it. */
  locale: Locale | null;
}

export type ChannelType = "email" | "discord" | "slack" | "telegram" | "webhook";

export interface ChannelDto {
  id: string;
  formId: string;
  type: ChannelType;
  /** Non-secret summary, e.g. the recipient address. */
  label: string;
  enabled: boolean;
  createdAt: number;
  /** Email channels: whether the recipient address is verified. */
  recipientVerified?: boolean;
  /** Result of the most recent "Send test". */
  lastTest: ChannelTestResult | null;
}

export interface ChannelTestResult {
  at: number;
  ok: boolean;
  message: string;
}

export interface EmailAddressDto {
  id: string;
  email: string;
  verified: boolean;
  verifiedAt: number | null;
  /** When the last verification email went out (resends have a cooldown). */
  verificationSentAt: number | null;
  createdAt: number;
  /** We've stopped emailing this address after a hard bounce or a spam complaint. */
  bounced?: boolean;
}

export interface EmailSettingsDto {
  byok: {
    configured: boolean;
    /** e.g. "re_••••abcd" */
    keyHint: string | null;
    from: string | null;
    /** false when Resend rejected the key; see `error`. */
    healthy: boolean;
    error: string | null;
  };
  usage: {
    instantToday: number;
    instantLimit: number;
  };
  /** Hour of day (UTC) digests are sent. */
  digestHourUtc: number;
}

/** Returned only when a channel is created or its secret rotated. */
export interface CreatedChannelDto extends ChannelDto {
  /** Webhook signing secret. Shown once. */
  secret?: string;
}

/**
 * Body of `submission.created` webhooks. Verify `X-Sendm8-Signature` (`t=<unix>,v1=<hex>`),
 * where v1 = HMAC-SHA256(secret, `${t}.${rawBody}`).
 */
export interface WebhookPayload {
  event: "submission.created" | "test";
  form: { id: string; name: string };
  submission: {
    id: string;
    createdAt: string;
    data: Record<string, FieldValue>;
    subject: string | null;
    replyTo: string | null;
    referrer: string | null;
    country: string | null;
    /** Uploaded files. `url` is a signed download link that expires. */
    files: { field: string; name: string; size: number; type: string; url: string }[];
  };
}

// ── Abuse & admin ───────────────────────────────────────────────────────────

export type AbuseReason = "phishing" | "spam" | "malware" | "impersonation" | "other";

/**
 * `site` refuses submissions whose Origin or Referer host is the blocked hostname or a subdomain of it
 * (worker/src/lib/site-block.ts). Those headers can be forged or left out, so it only stops honest browsers.
 */
export type BlocklistType = "ip_hash" | "email" | "email_domain" | "user" | "site";

export interface AdminReportDto {
  id: string;
  reason: AbuseReason;
  details: string | null;
  reporterEmail: string | null;
  createdAt: number;
  resolvedAt: number | null;
  form: { id: string; name: string; status: FormStatus; flaggedReason: string | null; ownerEmail: string | null } | null;
}

/** Who's using the instance, and whether their forms receive real traffic. */
export interface AdminGrowthDto {
  users: number;
  usersLast7d: number;
  forms: number;
  formsLast7d: number;
  /** Forms with a submission from a public website, not from the owner's own address, in the window. */
  liveForms30d: number;
  liveForms7d: number;
  /** Answers to "How did you hear about sendm8?", most common first. "skipped" counts people who declined. */
  sources: { source: HeardFrom | "skipped"; count: number }[];
  /** Public sites sending real submissions in the last 30 days. */
  topSites: { host: string; forms: number; submissions: number }[];
  /** Which assistant or builder, for people who answered ai_assistant or ai_builder and named one. */
  aiNamed: { name: string; count: number }[];
  /** Forms by the `_via` field in the snippet they were built from (llms, mcp, guide-…), last 90 days. */
  via: { via: string; forms: number; submissions: number }[];
  /** Calls to the public MCP server in the last 30 days. Bots are counted apart, by user agent. */
  mcp: { calls: number; botCalls: number; clients: { client: string; event: string; calls: number }[] };
}

/** Range for the admin pulse: the last N days against the N days before them. */
export const PULSE_RANGES = [7, 30, 90] as const;
export type PulseRange = (typeof PULSE_RANGES)[number];

/** Totals for one period, so the pulse can show each against the period before it. */
export interface PulseTotals {
  delivered: number;
  spam: number;
  forms: number;
  formsNoAccount: number;
  accounts: number;
  /** Forms with at least one delivered submission. */
  activeForms: number;
  /** Forms with a delivered submission from a public site, not from their owner. */
  liveForms: number;
  /** Emails sent by sendm8 (system and owner notifications). */
  emails: number;
  /** Hard bounces and complaints recorded. */
  bounces: number;
}

/** The admin overview: daily series, period totals, the form funnel and who's arriving. */
export interface AdminPulseDto {
  days: PulseRange;
  /** Everything ever, for scale. */
  allTime: { accounts: number; forms: number; submissions: number };
  current: PulseTotals;
  previous: PulseTotals;
  /** One row per UTC day in the current period, oldest first, with zeros filled in. */
  daily: { day: string; delivered: number; spam: number; forms: number; formsNoAccount: number; accounts: number; emails: number; bounces: number }[];
  /** Forms with a delivered submission, per week (Monday, UTC), the last 12 weeks, oldest first. */
  weeklyActive: { week: string; forms: number }[];
  /** Forms created in the period, and how far each got. */
  funnel: { created: number; confirmed: number; submitted: number; live: number; claimed: number };
  /** Where delivered submissions came from in the period (ISO country code), busiest first. */
  countries: { country: string; submissions: number }[];
  /** Language of forms created in the period: the account's for account forms, the detected one otherwise. */
  languages: { locale: string; forms: number }[];
  recentAccounts: {
    id: string;
    name: string;
    email: string;
    createdAt: number;
    forms: number;
    channels: number;
    heardFrom: string | null;
    heardFromDetail: string | null;
    locale: string | null;
  }[];
  recentForms: {
    id: string;
    owner: string | null;
    account: boolean;
    status: FormStatus;
    createdAt: number;
    submissions: number;
    /** The first public site it was posted from, if any. */
    site: string | null;
    country: string | null;
    via: string | null;
  }[];
}

/** Where forms are hosted, judged by the referrer's hostname. Fixed order: builders, then hosts, then the rest. */
export const HOST_GROUPS = [
  "Lovable",
  "Bolt",
  "v0/Vercel",
  "WorkBuddy",
  "deed.page",
  "Netlify",
  "Cloudflare Pages",
  "GitHub Pages",
  "Firebase",
  "surge.sh",
  "Replit",
  "Framer",
  "Webflow",
  "Custom domain",
  "Local dev",
  "Unknown",
] as const;
export type HostGroup = (typeof HOST_GROUPS)[number];

/** Non-spam submissions and distinct forms per host group. A form posted to from several hosts counts in each. */
export interface AdminHostsDto {
  groups: { group: HostGroup; submissions30d: number; forms30d: number; submissions: number; forms: number }[];
  /** Across every group; forms are distinct overall, so this isn't the sum of the rows. */
  total: { submissions30d: number; forms30d: number; submissions: number; forms: number };
}

export type ErrorSource = "worker" | "browser";

/** One grouped error, like an issue in Sentry: every occurrence with the same fingerprint counts here. */
export interface ErrorGroupDto {
  id: string;
  source: ErrorSource;
  name: string;
  message: string;
  /** Stack from the latest occurrence, with emails and tokens scrubbed. */
  stack: string | null;
  /** Where the latest occurrence happened: route, page path, job, browser. */
  context: Record<string, string>;
  count: number;
  firstSeenAt: number;
  lastSeenAt: number;
  resolvedAt: number | null;
}

export interface BlocklistEntryDto {
  type: BlocklistType;
  value: string;
  reason: string | null;
  createdAt: number;
}

export interface AdminUsageDto {
  day: string;
  submissions: number;
  systemEmails: number;
  systemEmailLimit: number;
  /** Rough D1 rows written today, against the free plan limit of 100k per day. */
  estimatedWrites: number;
  topForms: { formId: string; submissions: number }[];
  /** Stored upload bytes across the platform, against the R2 cap. */
  storageBytes: number;
  storageLimitBytes: number;
  /** Size of the D1 database (null if it couldn't be read), against the plan's per-database cap. */
  databaseBytes: number | null;
  databaseLimitBytes: number;
}
