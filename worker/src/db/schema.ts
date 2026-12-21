import type { Locale } from "@sendm8/shared/i18n";
import { sql } from "drizzle-orm";
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { AbuseReason, ChannelTestResult, Delivery, FormKind, FormSettings, FormStatus, SubmissionMeta, SubmissionStatus } from "@sendm8/shared";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
};

// ── Better Auth core tables ────────────────────────────────────────────────

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  ...timestamps,
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ...timestamps,
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ── sendm8 ─────────────────────────────────────────────────────────────────

export const forms = sqliteTable(
  "forms",
  {
    id: text("id").primaryKey(),
    /** NULL for unclaimed zero-signup forms. */
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: text("status").$type<FormStatus>().notNull().default("active"),
    /** Hostnames allowed to submit. Empty = any. */
    allowedOrigins: text("allowed_origins", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    redirectUrl: text("redirect_url"),
    settings: text("settings", { mode: "json" }).$type<FormSettings>().notNull().default(sql`'{}'`),
    /** Owner email for zero-signup forms. */
    ownerEmail: text("owner_email"),
    /**
     * The inbox `owner_email` lands in (`inboxKey()`: no +tag, Gmail without dots), so limits can count
     * all of one person's aliases together. Only for limits: mail still goes to `owner_email`.
     */
    ownerInbox: text("owner_inbox"),
    turnstileSecretEnc: text("turnstile_secret_enc"),
    /** Set by abuse reports or admins. Submissions to flagged forms are held, not delivered. */
    flaggedReason: text("flagged_reason"),
    /** Set when an admin has reviewed the form; skips the sensitive-field hold. */
    reviewedAt: integer("reviewed_at"),
    createdAt: integer("created_at").notNull(),
    /**
     * "form" takes submissions at /f/; "list" takes sign-ups at /l/ into `subscribers` and sends nothing
     * to the people on it. Both share confirmation, claiming, allowed origins, Turnstile and the admin tools.
     */
    kind: text("kind").$type<FormKind>().notNull().default("form"),
    /** Lists only: how many rows `subscribers` holds for it, kept in step in the same batch as each insert and delete. */
    subscriberCount: integer("subscriber_count").notNull().default(0),
  },
  (t) => [
    index("forms_user_idx").on(t.userId),
    // One form and one list per owner address: /f/you@example.com and /l/you@example.com are separate endpoints.
    uniqueIndex("forms_owner_email_kind_idx").on(t.ownerEmail, t.kind),
    index("forms_owner_inbox_idx").on(t.ownerInbox),
    // The admin console's new-forms feed reads forms newest first by time.
    index("forms_created_idx").on(t.createdAt),
  ],
);

export const emailAddresses = sqliteTable(
  "email_addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    verifiedAt: integer("verified_at"),
    tokenHash: text("token_hash"),
    tokenSentAt: integer("token_sent_at"),
    /** When the one reminder about an unconfirmed email endpoint went out. Never more than one. */
    remindedAt: integer("reminded_at"),
    /**
     * "How did you hear about sendm8?", answered on the page after confirming a no-account form, for an
     * owner with no account to keep it in. Copied to user_settings when the address comes into one that
     * hasn't answered (claimFormsForAddresses), so nobody is asked twice. Null when not answered here.
     */
    heardFrom: text("heard_from"),
    heardFromDetail: text("heard_from_detail"),
    heardFromAt: integer("heard_from_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("email_addresses_user_email_idx").on(t.userId, t.email),
    index("email_addresses_token_idx").on(t.tokenHash),
    // Looking an address up across every account (a sign-in code's request) without the user it's on.
    index("email_addresses_email_idx").on(t.email),
  ],
);

/**
 * Addresses we've stopped emailing: a hard bounce (the mailbox doesn't exist) or a spam complaint,
 * reported by Resend's webhook. Sending to them again only hurts the sender's reputation.
 */
export const emailSuppressions = sqliteTable("email_suppressions", {
  /** Lowercased. */
  email: text("email").primaryKey(),
  reason: text("reason").$type<"bounce" | "complaint">().notNull(),
  detail: text("detail"),
  createdAt: integer("created_at").notNull(),
});

export const channels = sqliteTable(
  "channels",
  {
    id: text("id").primaryKey(),
    formId: text("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    type: text("type").$type<"email" | "discord" | "slack" | "telegram" | "webhook">().notNull(),
    /** AES-GCM encrypted JSON config. */
    configEnc: text("config_enc").notNull(),
    /** Non-secret summary for display, e.g. "#general" or "you@example.com". */
    label: text("label").notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    lastTest: text("last_test", { mode: "json" }).$type<ChannelTestResult>(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("channels_form_idx").on(t.formId)],
);

export const submissions = sqliteTable(
  "submissions",
  {
    /** ULID: sortable by time, used as the pagination cursor. */
    id: text("id").primaryKey(),
    formId: text("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    data: text("data", { mode: "json" }).$type<Record<string, string | string[]>>().notNull(),
    meta: text("meta", { mode: "json" }).$type<SubmissionMeta>().notNull(),
    spamScore: real("spam_score").notNull().default(0),
    status: text("status").$type<SubmissionStatus>().notNull(),
    starred: integer("starred", { mode: "boolean" }).notNull().default(false),
    deliveries: text("deliveries", { mode: "json" }).$type<Delivery[]>().notNull().default(sql`'[]'`),
    /** Set only while a delivery awaits retry (partial index keeps it cheap). */
    retryAt: integer("retry_at"),
    /** When this submission is due to go out in a digest email (partial index). */
    digestAt: integer("digest_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("submissions_form_idx").on(t.formId, t.id),
    index("submissions_retry_idx").on(t.retryAt).where(sql`retry_at IS NOT NULL`),
    index("submissions_digest_idx").on(t.digestAt).where(sql`digest_at IS NOT NULL`),
  ],
);

/**
 * People who signed up to a list (a `forms` row with kind "list"). sendm8 never emails them: the list's
 * owner exports it and writes to them with their own tool. One row per inbox per list, so a repeat
 * sign-up (or the same Gmail address with dots or a +tag) finds the row already there and changes nothing.
 */
export const subscribers = sqliteTable(
  "subscribers",
  {
    /** ULID: sortable by time, so "signed up since" is a range on the primary key. */
    id: text("id").primaryKey(),
    listId: text("list_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    /** The address as typed (trimmed). */
    email: text("email").notNull(),
    /** `inboxKey(email)`: what makes two spellings of one inbox the same subscriber. */
    inbox: text("inbox").notNull(),
    name: text("name"),
    /** Any other fields the sign-up form sent, size-capped (lib/lists.ts). */
    fields: text("fields", { mode: "json" }).$type<Record<string, string>>().notNull().default(sql`'{}'`),
    /** 1 for the first sign-up, then one more than the highest on the list. Removing someone leaves a gap, unless they were last. */
    position: integer("position").notNull(),
    // The consent record: when (created_at), from where (ip_hash, source) and what they agreed to (consent).
    /** The `_consent` text the page sent, saying what the person agreed to. */
    consent: text("consent"),
    /** The page the sign-up came from (Referer, or Origin when the page sends no Referer). */
    source: text("source"),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [uniqueIndex("subscribers_list_inbox_idx").on(t.listId, t.inbox), uniqueIndex("subscribers_list_position_idx").on(t.listId, t.position)],
);

export const usageDaily = sqliteTable(
  "usage_daily",
  {
    /** "form" | "user" | "system_email" */
    scope: text("scope").notNull(),
    scopeId: text("scope_id").notNull(),
    /** YYYY-MM-DD (UTC) */
    day: text("day").notNull(),
    submissions: integer("submissions").notNull().default(0),
    emails: integer("emails").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.scope, t.scopeId, t.day] })],
);

export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  resendKeyEnc: text("resend_key_enc"),
  resendKeyHint: text("resend_key_hint"),
  resendFrom: text("resend_from"),
  /** Set when the key last validated or sent successfully; cleared when Resend rejects it. */
  resendVerifiedAt: integer("resend_verified_at"),
  resendKeyError: text("resend_key_error"),
  /** "How did you hear about sendm8?": a HeardFrom value, or "skipped". Null until asked. */
  heardFrom: text("heard_from"),
  /** Optional free text with the answer ("a friend at work", "Claude"). */
  heardFromDetail: text("heard_from_detail"),
  heardFromAt: integer("heard_from_at"),
  /** The language they read the dashboard in, and the one their emails are written in. Null until the dashboard first saves it. */
  locale: text("locale").$type<Locale>(),
});

export const abuseReports = sqliteTable(
  "abuse_reports",
  {
    id: text("id").primaryKey(),
    formId: text("form_id").notNull(),
    reason: text("reason").$type<AbuseReason>().notNull(),
    details: text("details"),
    reporterEmail: text("reporter_email"),
    /** Used to count distinct reporters, never shown. */
    ipHash: text("ip_hash"),
    resolvedAt: integer("resolved_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("abuse_reports_form_idx").on(t.formId, t.createdAt)],
);

export const blocklist = sqliteTable(
  "blocklist",
  {
    /** "ip_hash" | "email" | "email_domain" | "user" */
    type: text("type").notNull(),
    value: text("value").notNull(),
    reason: text("reason"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.type, t.value] })],
);

/** Running totals of stored file bytes (R2), for per-owner and platform-wide caps. */
export const storageUsage = sqliteTable(
  "storage_usage",
  {
    /** "global" | "user" | "form" (unclaimed forms) */
    scope: text("scope").notNull(),
    scopeId: text("scope_id").notNull(),
    bytes: integer("bytes").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.scope, t.scopeId] })],
);

/** Small key/value settings the instance learns at runtime (e.g. its own URL when APP_URL isn't set). */
export const instanceSettings = sqliteTable("instance_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

/** Grouped errors from the Worker and browsers, like issues in Sentry. One row per fingerprint. */
export const errorGroups = sqliteTable(
  "error_groups",
  {
    /** Hash of source, error name, normalised message and top stack frames. */
    id: text("id").primaryKey(),
    /** "worker" | "browser" */
    source: text("source").notNull(),
    name: text("name").notNull(),
    message: text("message").notNull(),
    stack: text("stack"),
    /** Context of the latest occurrence (route, page, job, browser). */
    context: text("context", { mode: "json" }).$type<Record<string, string>>().notNull(),
    count: integer("count").notNull().default(1),
    firstSeenAt: integer("first_seen_at").notNull(),
    lastSeenAt: integer("last_seen_at").notNull(),
    resolvedAt: integer("resolved_at"),
  },
  (t) => [index("error_groups_last_seen_idx").on(t.lastSeenAt)],
);
