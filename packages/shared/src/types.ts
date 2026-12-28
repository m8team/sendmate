import type { Locale } from "./i18n/locales";
import type { Limits } from "./limits";
import type { AdminNeedMoreDto } from "./need-more";

export type FormStatus = "active" | "paused" | "pending_confirmation" | "disabled";

/** A form takes submissions at `/f/`; a list takes sign-ups at `/l/` and never emails the people on it. */
export type FormKind = "form" | "list";

/** The name an email endpoint gives the form or list it makes. Its notifications go by the website instead until the owner renames it. */
export const defaultFormName = (email: string, kind: FormKind = "form") => (kind === "list" ? `List for ${email}` : `Form for ${email}`);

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
  /**
   * The request that opened this no-account form endpoint without storing a message: a test post (`_test`).
   * For the admin console, which otherwise reads a new form's request from its first message. Never sent
   * to the owner (lib/dto.ts), and removed when the owner confirms or claims the form or says "Not me".
   */
  opener?: EndpointOpener;
}

/**
 * What a stored first message's meta would have said about the request that opened an endpoint, and no
 * more: the same IP hash, country, user agent and referrer, the `_site` and `_via` it named (never its
 * `_replyto` or `_cc`), and its spam reasons.
 */
export interface EndpointOpener extends Pick<SubmissionMeta, "ipHash" | "country" | "userAgent" | "referrer" | "special" | "spamReasons"> {
  test: true;
  at: number;
}

/** A no-account form's flagged reason once its owner said "Not me": disabled for good, its messages deleted. */
export const DECLINED_REASON = "declined_by_recipient";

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
  /** The public website a message came from, as a hostname, or null when none has. Forms only, on `GET /api/forms/:id`. */
  liveSite?: string | null;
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

/**
 * "How did you hear about sendm8?": the choices offered, in order, in the dashboard and on the page after
 * confirming a no-account form. One AI answer: people split the same tool across "assistant" and
 * "builder" (Freebuff was both), so the line between them told us nothing.
 */
export const HEARD_FROM_CHOICES = ["search", "ai_tool", "github", "social", "friend", "article", "other"] as const;
/** The two AI answers offered before ai_tool. Stored answers keep them; they read as ai_tool (heardFromGroup). */
export const HEARD_FROM_LEGACY = ["ai_assistant", "ai_builder"] as const;
/** Every answer that can be stored or sent: an old cached dashboard may still send a legacy one. */
export const HEARD_FROM_SOURCES = [...HEARD_FROM_CHOICES, ...HEARD_FROM_LEGACY] as const;
export type HeardFrom = (typeof HEARD_FROM_SOURCES)[number];
export type HeardFromChoice = (typeof HEARD_FROM_CHOICES)[number];

/** The answer as it's counted: the legacy AI answers are ai_tool. Anything else is returned as it is. */
export function heardFromGroup<T extends string>(source: T): T | "ai_tool" {
  return source === "ai_assistant" || source === "ai_builder" ? "ai_tool" : source;
}

/**
 * Names to tap under the AI answer, because almost nobody types one. Assistants first, then the builders
 * people have named or whose pages post to sendm8 (see built-with.ts). Product names, never translated.
 * Twelve short names: three rows at 390 px.
 */
export const HEARD_FROM_AI_NAMES = ["ChatGPT", "Claude", "Gemini", "Grok", "Muse", "Freebuff", "Lovable", "Bolt", "v0", "Replit", "Cursor", "WorkBuddy"] as const;

/** The free-text detail is optional and capped, here and in the API. */
export const HEARD_FROM_DETAIL_MAX = 200;
/**
 * How long after answering the detail (a name, who to thank) can still be filled in or changed. The
 * answer itself is written once and never switched: it's what gets counted, and a stale tab or a replayed
 * request mustn't rewrite it. The detail only refines it, so it stays open while the question is on screen.
 */
export const HEARD_FROM_DETAIL_MINUTES = 10;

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
  /** Which AI tool, for people who gave the AI answer (ai_tool, or ai_assistant / ai_builder before it) and named one. */
  aiNamed: { name: string; count: number }[];
  /** Forms by the `_via` field in the snippet they were built from (llms, mcp, guide-…), last 90 days. */
  via: { via: string; forms: number; submissions: number }[];
  /** Calls to the public MCP server in the last 30 days. Bots are counted apart, by user agent. */
  mcp: { calls: number; botCalls: number; clients: { client: string; event: string; calls: number }[] };
  /** Who opened "Need more?" in the dashboard, and what they picked. */
  needMore: AdminNeedMoreDto;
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
  /** Where delivered submissions came from in the period (ISO country code, T1 for Tor, ?? for unknown), busiest first. */
  countries: { country: string; submissions: number }[];
  /**
   * Where the period's new accounts are, busiest first. An account keeps no country, so this is the country
   * of the first message a browser sent to one of its forms, usually the owner's own test. ?? when there's
   * none: a script's or an AI tool's message says where its server is, not where the owner is.
   */
  accountCountries: { country: string; accounts: number }[];
  /** Language of forms created in the period: the account's for account ones, the detected one otherwise. Lists' are in the list pulse. */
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
  /** The newest forms. The newest lists are in the list pulse (AdminListPulseDto.recent). */
  recentForms: {
    id: string;
    owner: string | null;
    account: boolean;
    status: FormStatus;
    createdAt: number;
    /** Delivered submissions. */
    submissions: number;
    /** The first public site it was posted from, if any. */
    site: string | null;
    country: string | null;
    via: string | null;
  }[];
}

/**
 * A list as the console's tables of lists show it: who owns it, how full it is, and the site its newest
 * sign-up came from. Never who signed up.
 */
export interface AdminListSummary {
  id: string;
  name: string;
  owner: string | null;
  account: boolean;
  status: FormStatus;
  createdAt: number;
  people: number;
  /** The cap it's under now: an account list's, a confirmed no-account one's, or an unconfirmed one's. */
  cap: number;
  /** The hostname of the page its newest sign-up came from. */
  site: string | null;
}

/** A list pulse's totals for one period. */
export interface ListPulseTotals {
  /** New lists. */
  lists: number;
  listsNoAccount: number;
  /** People who signed up to any list. */
  signUps: number;
  /** Lists that got at least one sign-up. */
  activeLists: number;
}

/**
 * The overview's figures for sign-up lists, over the same periods as the pulse: lists made and how far they
 * got, who's growing, how full they are and which sites sign-ups come from. Counts, sites and owners only.
 */
export interface AdminListPulseDto {
  days: PulseRange;
  /** Every list now: how many, the people on them, how many are without an account, and how full. */
  allTime: { lists: number; people: number; noAccountLists: number; noAccountPeople: number; nearCap: number; full: number };
  current: ListPulseTotals;
  previous: ListPulseTotals;
  /** One row per UTC day in the current period, oldest first, with zeros filled in. */
  daily: { day: string; lists: number; listsNoAccount: number; signUps: number }[];
  /** Lists created in the period, and how far each got: `sized` is `funnelSize` people or more. */
  funnel: { created: number; confirmed: number; signedUp: number; sized: number; claimed: number };
  funnelSize: number;
  /** The lists with the most sign-ups in the period, most first. */
  growing: (AdminListSummary & { signUps: number })[];
  /** The lists with the most people now. */
  biggest: AdminListSummary[];
  /** Lists at 80% of their cap or more, fullest first. */
  nearCap: AdminListSummary[];
  /** Sites sign-ups came from in the period (the page's hostname; local dev servers and sendm8 itself left out). */
  sites: { site: string; signUps: number; lists: number }[];
  /** Language of lists created in the period. */
  languages: { locale: string; lists: number }[];
  /** The newest lists. */
  recent: AdminListSummary[];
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
  /** The same for lists, by the page each sign-up came from, over the last 30 and 90 days. */
  lists: {
    groups: { group: HostGroup; signUps30d: number; lists30d: number; signUps90d: number; lists90d: number }[];
    total: { signUps30d: number; lists30d: number; signUps90d: number; lists90d: number };
  };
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
  /** The most one form's count can reach in a day, per code and kind. */
  formCap: number;
  /** The same refusals by the form they were sent to, most refused first. `today` and `lastDay` are UTC days. */
  forms: {
    formId: string;
    name: string;
    owner: string | null;
    hasAccount: boolean;
    code: string;
    kind: "browser" | "script";
    today: number;
    total: number;
    lastDay: string;
  }[];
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
  /** Sign-ups to any list today. */
  signUps: number;
  systemEmails: number;
  systemEmailLimit: number;
  /** Rough D1 rows written today, against the free plan limit of 100k per day. */
  estimatedWrites: number;
  topForms: { formId: string; submissions: number }[];
  /** Today's busiest lists by sign-ups. */
  topLists: { listId: string; signUps: number }[];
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
  /**
   * Set when these are the details of the test post that opened a no-account endpoint, which stored no
   * message (FormSettings.opener), rather than of a stored message.
   */
  test?: true;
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
   * The request that created a no-account form: its first submission, or when it has none, the test post
   * that opened it (`test` set). Null when neither is kept, as for a form made in the dashboard.
   * For a list, its first sign-up's page and IP hash only: sign-ups keep no country or user agent.
   */
  first: AdminRequestMeta | null;
  /**
   * Where it was made: in the dashboard, or by a post to its owner's address (`/f/<address>`, `/l/<address>`).
   * Still "address" once it's claimed into an account. With `first` null, it's how the console says why.
   */
  madeVia: MadeVia;
}

export type MadeVia = "dashboard" | "address";

/**
 * One sign-up to a list, as the console shows it: when, its place, the site and IP hash it came from, and
 * the names of the fields it sent. Never who signed up or what they typed.
 */
export interface AdminSignUpItem {
  id: string;
  createdAt: number;
  /** Its place on the list. */
  position: number;
  ipHash: string | null;
  /** The hostname of the page it came from. Not the whole address, which can carry what the person typed. */
  site: string | null;
  /** Names of the fields it sent besides email and name. */
  fields: string[];
  list: AdminFormRef;
}

export interface OffenderGroup {
  key: string;
  count: number;
  /** For form groups: how many are no-account and still unconfirmed, the ones a bulk disable would touch. */
  unconfirmed?: number;
  /** For submission groups by form, and sign-up groups by list: its owner. */
  label?: string;
}

/** The biggest groups in a window, so a flood from one inbox, IP, country or site stands out. */
export interface AdminOffendersDto {
  window: ActivityWindow;
  forms: { total: number; capped: boolean; inbox: OffenderGroup[]; domain: OffenderGroup[]; ip: OffenderGroup[]; country: OffenderGroup[]; site: OffenderGroup[] };
  /** `message`: identical text (values other than email addresses and sensitive fields; held ones left out). */
  submissions: { total: number; capped: boolean; ip: OffenderGroup[]; country: OffenderGroup[]; site: OffenderGroup[]; form: OffenderGroup[]; message: OffenderGroup[] };
  /** Sign-ups to lists in the window. They keep no country, so there's no country group. */
  signUps: { total: number; capped: boolean; ip: OffenderGroup[]; site: OffenderGroup[]; list: OffenderGroup[] };
}

/** One "is something wrong right now?" figure: the last hour and day against their usual level. */
export interface NowMetric {
  key: "forms" | "formsNoAccount" | "lists" | "listsNoAccount" | "submissions" | "spam" | "signUps" | "emails" | "confirmations";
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
   * The instance's hourly cap on new no-account forms and lists, one count for both (limits.zeroSignupFormsPerHour), read from the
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

/**
 * One page of the console's Lists tab: each list with its people against its cap, recent sign-ups, where they
 * come from and whether its form asks for anything it shouldn't. Counts, sites and field names only.
 */
export interface AdminListListItem extends AdminFormRef {
  people: number;
  /** The cap it's under now (see AdminListSummary). */
  cap: number;
  signUps24h: number;
  signUps7d: number;
  lastSignUpAt: number | null;
  /** The busiest site among its newest sign-ups, and how many sites those came from. */
  site: string | null;
  sites: number;
  /** Password-like field names its form sent in the last 30 days, which were refused and never kept. */
  refusedFields: string[];
  /** Kept field names a waitlist rarely needs (a one-time code, bank details…), among its newest sign-ups. */
  watchFields: string[];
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
  /** For an account's list: the people on all of the account's lists, against the cap across them. */
  account: { lists: number; people: number; cap: number } | null;
}

export interface AdminFormDetailDto {
  form: AdminFormRef & { allowedOrigins: string[]; redirectUrl: string | null; reviewedAt: number | null; locale: string | null; madeVia: MadeVia };
  /** The test post that opened this no-account endpoint without storing a message (`test` set), while it's kept. */
  opener: AdminRequestMeta | null;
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
  /** People across all of their lists. */
  people: number;
  lastSeenAt: number | null;
  suspended: boolean;
  heardFrom: string | null;
}

/**
 * What an owner said about how they found sendm8, next to what their forms say ("built with", by the
 * page hosts their submissions and sign-ups came from: built-with.ts). For an account, the answer from
 * user_settings; for a no-account owner, the one given on the confirmed page.
 */
export interface AdminSourceInfo {
  heardFrom: string | null;
  heardFromDetail: string | null;
  /** Most forms first. `forms` counts their forms and lists with a page from that tool among their newest submissions. */
  builtWith: { tool: string; likely: boolean; forms: number }[];
}

/** GET /api/admin/sources: keyed by user id and by no-account owner address (lowercased). */
export interface AdminSourcesDto {
  users: Record<string, AdminSourceInfo>;
  owners: Record<string, AdminSourceInfo>;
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
  /**
   * Forms and lists, each tagged by `kind`. A list has no submissions or channels: `people`, `cap`, `signUps7d`
   * and `lastSignUpAt` instead (null for a form).
   */
  forms: (AdminFormRef & {
    submissionsMonth: number;
    submissions30d: number;
    lastSubmissionAt: number | null;
    channels: number;
    people: number | null;
    cap: number | null;
    signUps7d: number | null;
    lastSignUpAt: number | null;
  })[];
  /** The people on all of their lists, against the cap across an account's lists. */
  lists: { people: number; cap: number };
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
