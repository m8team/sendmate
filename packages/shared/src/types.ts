import type { Locale } from "./i18n/locales";
import type { Limits } from "./limits";

export type FormStatus = "active" | "paused" | "pending_confirmation" | "disabled";

/** A form takes submissions at `/f/`; a list takes sign-ups at `/l/` and never emails the people on it. */
export type FormKind = "form" | "list";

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
   * The owner's server or app posts to this form, so a post without a browser's user agent or page address
   * isn't a sign of spam (`no_browser`). Off by default; only a form in an account can turn it on.
   */
  serverPosts?: boolean;
  /**
   * The language emails to the owner are written in, while the form isn't in an account. Detected from its
   * first real submission (see i18n/detect.ts); the owner can change it from the confirm page.
   */
  locale?: Locale;
  /**
   * When a notification first showed this no-account form's owner what signing in adds, on the first message
   * that looked like a visitor's rather than their own test (worker pipeline/claim-invite.ts). Shown once.
   */
  claimInviteAt?: number;
}

export interface SubmissionMeta {
  ipHash: string | null;
  country: string | null;
  userAgent: string | null;
  referrer: string | null;
  /** Special underscore fields submitted with the form (_subject, _replyto, _cc…). */
  special: Record<string, string>;
  spamReasons: string[];
  /**
   * Set when the form's owner moved this submission into or out of spam themselves. It's the only say on a
   * sender that doesn't come from the spam check, so the check goes by it the next time that sender writes.
   */
  ownerVerdict?: "spam" | "not_spam";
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
  /**
   * With `pending`, in JSON responses: a private link that answers whether the owner has confirmed yet
   * (`GET`, JSON). It works for this form only, for 7 days.
   */
  status_url?: string;
}

/**
 * The answer to a test submission (`_test=1`, or the header `X-Sendm8-Test: 1`): what a real submission
 * exactly like it would get, with nothing stored, delivered or counted. A test to a new email endpoint
 * still opens it and emails its owner the confirmation link, as a first real submission would.
 */
export interface SubmitTestReport {
  ok: true;
  test: true;
  stored: false;
  /**
   * What a real submission like this would get: `delivered` (the form is active), `waiting` (stored until
   * the owner confirms), `held` or `spam` (stored, not delivered), or `refused` (see `errors`, `origin`, `captcha`).
   */
  outcome: "delivered" | "waiting" | "held" | "spam" | "refused";
  /** Plain-English summary of the outcome and what to do next. */
  message: string;
  /** Only with outcome `delivered` or `waiting`: whether the form is active or waits for its owner to confirm. */
  form_status?: "active" | "pending";
  /** This test opened a new email endpoint. */
  created?: true;
  /** As in SubmitSuccess, while the form waits for its owner to confirm. */
  pending?: "confirmation";
  status_url?: string;
  /** Where a real submission would be redirected (`_next`, or the form's own redirect URL). */
  next?: string;
  /** What the spam checks made of this submission. Workers AI's check, which follows on an active form, isn't run. */
  spam: { verdict: "delivered" | "held" | "spam"; score: number; reasons: string[] };
  /** Special fields sendm8 acted on (`_subject`, `_replyto` or an alias of it, `_next`…). */
  special_fields: string[];
  /** Fields that look special but sendm8 ignores (`_captcha`, `g-recaptcha-response`…), so they aren't stored either. */
  ignored_fields: string[];
  /** The address a notification's Reply-To would be: `_replyto` (or `reply_to`, `replyTo`), else a valid `email` field. */
  reply_to: string | null;
  /** The site the request names (Origin, else Referer), and whether this form accepts posts from it. */
  origin: { host: string | null; allowed: boolean };
  /** The form's own Turnstile check: not required, or what this request's `cf-turnstile-response` token did. */
  captcha: "not_required" | "missing" | "passed" | "failed" | "unavailable";
  /** Field validation errors a real submission would be refused for. */
  errors: SubmitFieldError[];
}

/** The JSON answer to a sign-up to a list (`POST /l/<id>`). A repeat sign-up gets the same `position` as the first. */
export interface ListSignUpSuccess {
  ok: true;
  /** Set for a test sign-up (`_test=1`, or the header `X-Sendm8-Test: 1`): nobody was added, and `position` is the place a real one would get. */
  test?: true;
  /** The person's place on the list: 1 for the first sign-up, then one past the highest place on it. */
  position: number;
  /** How many people are on the list now. */
  count: number;
  next?: string;
  /** Set while the list waits for its owner to confirm: the sign-up is kept all the same. */
  pending?: "confirmation";
  message?: string;
  /** With `pending`: a private link that answers whether the owner has confirmed (`GET`, JSON), for 7 days. */
  status_url?: string;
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
  /** "list" for a sign-up list (`/l/`), whose people are under `/api/lists/:id/subscribers`. Missing from older Workers: treat as "form". */
  kind?: FormKind;
  status: FormStatus;
  /** The URL to put in a form's `action`: `/f/<id>` for a form, `/l/<id>` for a list. */
  endpoint: string;
  allowedOrigins: string[];
  redirectUrl: string | null;
  settings: FormSettings;
  flaggedReason: string | null;
  /** Whether the form verifies its own Turnstile widget. */
  turnstileConfigured: boolean;
  /** `/f/you@example.com` (or `/l/` for a list) style endpoint, for forms that started as zero-signup. */
  emailEndpoint: string | null;
  /** Lists only: how many people are on it. */
  subscriberCount?: number;
  createdAt: number;
  submissionsThisMonth: number;
  monthlyLimit: number;
  lastSubmissionAt: number | null;
  /** Folder counts. Only included on `GET /api/forms/:id`. */
  counts?: FolderCounts;
}

/** One person on a list, as its owner sees them. The hashed IP stays in the Worker. */
export interface SubscriberDto {
  id: string;
  /** The address as they typed it. */
  email: string;
  name: string | null;
  /** Other fields the sign-up form sent. */
  fields: Record<string, string>;
  /** Their place on the list: 1 for the first sign-up. */
  position: number;
  /** When they signed up (epoch ms), the time of their consent. */
  createdAt: number;
  /** What the page said they agreed to (`_consent`), if it said. */
  consent: string | null;
  /** The page they signed up on. */
  source: string | null;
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
  form: { id: string; name: string; kind: FormKind; status: FormStatus; flaggedReason: string | null; ownerEmail: string | null } | null;
}

/** Who's using the instance, and whether their forms receive real traffic. */
export interface AdminGrowthDto {
  users: number;
  usersLast7d: number;
  /** Forms only: lists are counted apart below. */
  forms: number;
  formsLast7d: number;
  lists: number;
  listsLast7d: number;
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
  /** New forms (lists are counted apart, in `lists`). */
  forms: number;
  formsNoAccount: number;
  /** New sign-up lists. */
  lists: number;
  /** People who signed up to any list. */
  signUps: number;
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
  allTime: { accounts: number; forms: number; submissions: number; lists: number; people: number };
  current: PulseTotals;
  previous: PulseTotals;
  /** One row per UTC day in the current period, oldest first, with zeros filled in. */
  daily: { day: string; delivered: number; spam: number; forms: number; formsNoAccount: number; lists: number; signUps: number; accounts: number; emails: number; bounces: number }[];
  /** Forms with a delivered submission, per week (Monday, UTC), the last 12 weeks, oldest first. */
  weeklyActive: { week: string; forms: number }[];
  /** Forms created in the period, and how far each got. Lists are left out: they never get a submission. */
  funnel: { created: number; confirmed: number; submitted: number; live: number; claimed: number };
  /** Where delivered submissions came from in the period (ISO country code), busiest first. */
  countries: { country: string; submissions: number }[];
  /** Language of forms and lists created in the period: the account's for account ones, the detected one otherwise. */
  languages: { locale: string; forms: number }[];
  recentAccounts: {
    id: string;
    name: string;
    email: string;
    createdAt: number;
    /** Forms only; lists apart. */
    forms: number;
    lists: number;
    channels: number;
    heardFrom: string | null;
    heardFromDetail: string | null;
    locale: string | null;
  }[];
  recentForms: {
    id: string;
    kind: FormKind;
    owner: string | null;
    account: boolean;
    status: FormStatus;
    createdAt: number;
    /** Delivered submissions; always 0 for a list. */
    submissions: number;
    /** People on a list; null for a form. */
    people: number | null;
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

/**
 * Submissions sendm8 refused, per error code and day, split by whether a browser or a script sent them.
 * Only requests that got past the rate limiter count, and each count stops at `cap` a day.
 */
export interface AdminRefusedDto {
  /** UTC days, oldest first. */
  days: string[];
  cap: number;
  /** Most refused first. `counts` lines up with `days`. */
  rows: { code: string; kind: "browser" | "script"; counts: number[]; total: number }[];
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

// ── Admin console ───────────────────────────────────────────────────────────

/** How far back the live activity pages look. */
export const ACTIVITY_WINDOWS = ["1h", "6h", "24h", "7d", "30d"] as const;
export type ActivityWindow = (typeof ACTIVITY_WINDOWS)[number];

/**
 * Filters shared by the activity feeds, top offenders and the bulk action. All optional.
 * `owner` is an email (matches that inbox: every +tag, and dots for Gmail) or a bare domain.
 * `ip` is an IP hash or the start of one (8+ characters). `site` matches the referrer's host and its subdomains.
 */
export interface ActivityFilters {
  window?: ActivityWindow;
  status?: string;
  country?: string;
  ip?: string;
  site?: string;
  owner?: string;
  account?: "yes" | "no";
  form?: string;
  /** Forms or sign-up lists only. */
  kind?: FormKind;
}

/** What a request told us, as stored on a submission. Raw IPs are never stored, only their hash. */
export interface AdminRequestMeta {
  ipHash: string | null;
  country: string | null;
  userAgent: string | null;
  referrer: string | null;
  /** The referrer's hostname. */
  site: string | null;
  spamReasons: string[];
  via: string | null;
}

export interface AdminFormRef {
  id: string;
  name: string;
  /** A form (`/f/`) or a sign-up list (`/l/`). The console tags every row with it. */
  kind: FormKind;
  status: FormStatus;
  /** The account's email for account forms, the endpoint address for no-account ones. */
  owner: string | null;
  /**
   * The inbox `owner` lands in (the Worker's `inboxKey()`: no +tag, no trailing dots, Gmail without dots).
   * The console groups, filters and blocks by this, so the browser never works it out itself.
   */
  inbox: string | null;
  userId: string | null;
  flaggedReason: string | null;
  createdAt: number;
}

/** One field of a submission as the admin console shows it: always plain text, never HTML. */
export interface AdminFieldValue {
  name: string;
  /** The value, arrays joined with ", ". Null while it's withheld because the field is sensitive. */
  value: string | null;
  /** True when `value` was cut short to keep a list page small. */
  truncated: boolean;
  /** The field asks for a password, card number, seed phrase or the like: shown only on request. */
  sensitive: boolean;
  /** Characters in the whole value. */
  length: number;
}

export interface AdminSubmissionContents {
  fields: AdminFieldValue[];
  /** Special fields kept in meta.special: _subject, _replyto and the like. */
  special: AdminFieldValue[];
  /** Uploaded files: name and size only, never a link. */
  files: { field: string; name: string; size: number }[];
  /** The start of the values, one line, sensitive ones left out. */
  preview: string;
  /** Fields past the list's limit, not listed. */
  omittedFields: number;
}

export interface AdminSubmissionItem {
  id: string;
  createdAt: number;
  status: SubmissionStatus;
  spamScore: number;
  /** What the visitor wrote, cut to a budget per value and per row (the full text comes one at a time). */
  contents: AdminSubmissionContents;
  meta: AdminRequestMeta;
  form: AdminFormRef;
}

export interface AdminNewFormItem {
  form: AdminFormRef;
  /** Stored submissions, counted up to 100. Always 0 for a list. */
  submissions: number;
  /** People on a list; null for a form. */
  people: number | null;
  /**
   * The request that created a no-account form (its first submission); null for forms made in the dashboard.
   * For a list, its first sign-up's page and IP hash only: sign-ups keep no country or user agent.
   */
  first: AdminRequestMeta | null;
}

export interface OffenderGroup {
  key: string;
  count: number;
  /** For form groups: how many are no-account and still unconfirmed, the ones a bulk disable would touch. */
  unconfirmed?: number;
  /** For submission groups by form: the form's owner. */
  label?: string;
}

/** The biggest groups in a window, so a flood from one inbox, IP, country or site stands out. */
export interface AdminOffendersDto {
  window: ActivityWindow;
  forms: { total: number; capped: boolean; inbox: OffenderGroup[]; domain: OffenderGroup[]; ip: OffenderGroup[]; country: OffenderGroup[]; site: OffenderGroup[] };
  /** `message`: identical text (values other than email addresses and sensitive fields; held ones left out). */
  submissions: { total: number; capped: boolean; ip: OffenderGroup[]; country: OffenderGroup[]; site: OffenderGroup[]; form: OffenderGroup[]; message: OffenderGroup[] };
}

/** One "is something wrong right now?" figure: the last hour and day against their usual level. */
export interface NowMetric {
  key: "forms" | "formsNoAccount" | "submissions" | "spam" | "signUps" | "emails" | "confirmations";
  label: string;
  hour: number | null;
  day: number;
  /** Average per hour and per day over the 7 days before the last 24 hours. Null when there's no hourly figure. */
  hourNormal: number | null;
  dayNormal: number;
  /** What `day` counts, when it isn't simply the last 24 hours. */
  dayLabel?: string;
}

export interface NewEndpointsPause {
  since: number;
  reason: string | null;
  by: string | null;
}

export interface AdminNowDto {
  at: number;
  metrics: NowMetric[];
  /** The admin's emergency switch: new no-account forms are refused while this is set. */
  pause: NewEndpointsPause | null;
  /** Automatic load shedding (D1 near its limits): spam isn't stored and new email endpoints are refused, until the UTC day ends. */
  shedding: boolean;
  /**
   * The instance's hourly cap on new no-account forms (limits.zeroSignupFormsPerHour), read from the
   * counter the submit path keeps for the current UTC clock hour. New ones are refused once `opened`
   * reaches `cap`, until `pausedUntil`; ops get a warning at `warnAt`.
   */
  hourlyCap: { opened: number; cap: number; warnAt: number; hourStart: number; pausedUntil: number | null };
  /** Today's (UTC) busiest inboxes by confirmation emails sent, against the per-inbox daily cap. */
  confirmInboxes: { inbox: string; sent: number }[];
  confirmInboxCap: number;
  openReports: number;
  openErrors: number;
}

export interface AdminFormListItem extends AdminFormRef {
  /** Submissions stored this month (UTC), from the usage counters. Always 0 for a list. */
  submissionsMonth: number;
  lastSubmissionAt: number | null;
  /** People on a list; null for a form. */
  people: number | null;
  /** A list's newest sign-up; null for a form. */
  lastSignUpAt: number | null;
}

/** A list's sign-up activity for the console: counts and times only, never who signed up. */
export interface AdminListActivity {
  people: number;
  /** The cap the list is under now: an account list's, a confirmed no-account one's, or an unconfirmed one's. */
  cap: number;
  last24h: number;
  last7d: number;
  lastSignUpAt: number | null;
  /** Sign-ups per UTC day, the last 14 days, oldest first, zeros filled in. */
  daily: { day: string; signUps: number }[];
  /** Sites sign-ups came from (the page's hostname), busiest first. */
  sites: { site: string; signUps: number }[];
  /**
   * The fields its sign-up form sends besides email and name, by name, among the newest sign-ups, most used
   * first: names only, never what anyone typed. `watch` marks a name a waitlist has little reason to ask
   * for (a one-time code, a security answer, identity or bank details).
   */
  fields: { name: string; signUps: number; watch: boolean }[];
  /**
   * Password-like fields its form sent in the last 30 days, which sendm8 refuses and never keeps, with how
   * many sign-ups sent each. Any at all is a strong sign of a phishing page.
   */
  refusedFields: { name: string; signUps: number }[];
}

export interface AdminFormDetailDto {
  form: AdminFormRef & { allowedOrigins: string[]; redirectUrl: string | null; reviewedAt: number | null; locale: string | null };
  user: { id: string; email: string; name: string; createdAt: number; suspended: boolean } | null;
  /** The endpoint address of a no-account form and where its confirmation stands. */
  address: { email: string; confirmedAt: number | null; confirmationSentAt: number | null; remindedAt: number | null } | null;
  /** Labels only. Channel secrets never leave the Worker. */
  channels: { id: string; type: string; label: string; enabled: boolean; createdAt: number }[];
  counts: { ok: number; spam: number; held: number; pending_challenge: number; month: number };
  /** For a list: its sign-up activity, in place of submissions, deliveries and channels it never has. Null for a form. */
  list: AdminListActivity | null;
  reports: AdminReportDto[];
  /** Whether the owner email or its domain is already blocked. */
  blocked: { email: boolean; domain: boolean };
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  createdAt: number;
  /** Forms only; lists apart. */
  forms: number;
  lists: number;
  lastSeenAt: number | null;
  suspended: boolean;
  heardFrom: string | null;
}

export interface AdminUserDetailDto {
  user: { id: string; name: string; email: string; emailVerified: boolean; createdAt: number };
  heardFrom: string | null;
  heardFromDetail: string | null;
  locale: string | null;
  /** Sign-in providers linked (github, google…). */
  providers: string[];
  suspension: { reason: string | null; createdAt: number } | null;
  /** Latest sessions: when, and from which browser. Session IPs aren't shown. */
  sessions: { createdAt: number; updatedAt: number; expiresAt: number; userAgent: string | null }[];
  addresses: { email: string; verifiedAt: number | null }[];
  /** Forms and lists, each tagged by `kind`. A list has no submissions or channels: `people` and `lastSignUpAt` instead. */
  forms: (AdminFormRef & { submissionsMonth: number; submissions30d: number; lastSubmissionAt: number | null; channels: number; people: number | null; lastSignUpAt: number | null })[];
}

export interface BulkDisablePreviewDto {
  /** No-account, unconfirmed forms and lists that match: what the action would disable (counted up to the cap). */
  matching: number;
  /** How many of `matching` are lists. */
  matchingLists: number;
  capped: boolean;
  /** Matches the action leaves alone: in an account, confirmed (live or paused), or already disabled. */
  skipped: number;
  inAccount: number;
  confirmed: number;
  disabled: number;
  sample: AdminFormRef[];
  /** Most forms one request disables; repeat it for more. */
  perRequest: number;
}

export interface BulkDisableResultDto {
  disabled: number;
  /** True when more matching forms are left for another request. */
  more: boolean;
}
