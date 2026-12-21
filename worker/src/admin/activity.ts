import { ACTIVITY_WINDOWS, type ActivityFilters, type ActivityWindow, type AdminFormRef, type AdminRequestMeta, type EndpointOpener, type FormKind, type FormStatus, type OffenderGroup, type SubmissionMeta } from "@sendm8/shared";
import { z } from "zod";
import { ApiError } from "../lib/api-error";
import { FORM_ID_PATTERN, ulidFloor } from "../lib/ids";
import { normaliseSite } from "../lib/site-block";
import { inboxKey } from "../lib/email-address";
import { MESSAGE_DATA_BYTES } from "./contents";

/**
 * Queries behind the admin console's activity pages: the submissions feed, the new-forms feed, top
 * offenders and the bulk action. Everything is bounded: submissions are read by id range (ids are ULIDs,
 * so a time window is a primary-key range), forms by created_at (indexed in migration 0012), and every
 * list has a LIMIT. Filters on request details (country, IP hash, site) read the stored meta JSON, so
 * they cost a scan of the window, never of the whole table.
 */

export const WINDOW_MS: Record<ActivityWindow, number> = {
  "1h": 3_600_000,
  "6h": 6 * 3_600_000,
  "24h": 86_400_000,
  "7d": 7 * 86_400_000,
  "30d": 30 * 86_400_000,
};

export const SUBMISSION_STATUSES = ["ok", "spam", "held", "pending_challenge"] as const;
export const FORM_STATUSES = ["active", "paused", "pending_confirmation", "disabled"] as const;

const text = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

/** Query-string filters, checked. Invalid values are refused rather than ignored, so a typo doesn't widen a bulk action. */
export const filtersSchema = z.object({
  window: z.enum(ACTIVITY_WINDOWS).optional(),
  status: text(30),
  country: text(2).refine((v) => !v || /^[A-Za-z0-9]{2}$/.test(v), "country: two letters, like GB or T1").transform((v) => v?.toUpperCase()),
  ip: text(32).refine((v) => !v || /^[0-9a-f]{8,32}$/i.test(v), "ip: an IP hash, or at least its first 8 characters").transform((v) => v?.toLowerCase()),
  site: text(300).transform((v, ctx) => {
    if (!v) return undefined;
    const site = normaliseSite(v);
    if (!site) ctx.addIssue({ code: "custom", message: "site: a hostname, like example.com" });
    return site ?? undefined;
  }),
  owner: text(254).transform((v) => v?.toLowerCase().replace(/^@/, "")),
  account: z.enum(["yes", "no"]).optional(),
  form: text(20).refine((v) => !v || FORM_ID_PATTERN.test(v), "form: a form id"),
  kind: z.enum(["form", "list"]).optional(),
});

export function parseFilters(query: Record<string, string>): ActivityFilters {
  const result = filtersSchema.safeParse(query);
  if (!result.success) throw new ApiError(422, "validation_failed", result.error.issues[0]?.message ?? "Invalid filter.");
  return result.data as ActivityFilters;
}

/**
 * Filters read from each submission's stored meta JSON (or the owner's domain), which no index covers, so
 * they scan the whole window. Over 30 days that could be every row stored, so they reach back 7 days at most.
 */
export const scanFilter = (f: ActivityFilters) => Boolean(f.country || f.ip || f.site || (f.owner && f.owner.indexOf("@") <= 0));
export const MAX_SCAN_WINDOW: ActivityWindow = "7d";

/** True when a filter narrows the set beyond the time window and status. */
export const isNarrowed = (f: ActivityFilters) => Boolean(f.owner || f.ip || f.country || f.site || f.form);

/**
 * The site a referrer names, as SQL: the same rule as siteOf(), so a site group and a site filter count
 * the same rows. Read it as siteOf()'s steps, one nested expression each.
 */
export function hostSql(url: string): string {
  const ref = `replace(lower(trim(${url})), '\\', '/')`;
  const rest = `ltrim(substr(${ref}, instr(${ref}, ':') + 1), '/')`;
  const cut = `replace(replace(${rest}, '?', '/'), '#', '/') || '/'`;
  const auth = `substr(${cut}, 1, instr(${cut}, '/') - 1)`;
  const hostPort = `substr(${auth}, length(rtrim(${auth}, replace(${auth}, '@', ''))) + 1) || ':'`;
  const host = `rtrim(substr(${hostPort}, 1, instr(${hostPort}, ':') - 1), '.')`;
  return `(CASE WHEN substr(${ref}, 1, 5) = 'http:' OR substr(${ref}, 1, 6) = 'https:' THEN nullif(${host}, '') END)`;
}

class Where {
  readonly parts: string[] = [];
  readonly params: unknown[] = [];
  add(sql: string, ...params: unknown[]) {
    this.parts.push(sql);
    this.params.push(...params);
  }
  toString() {
    return this.parts.length ? this.parts.join(" AND ") : "1";
  }
}

/** An IP hash filter on `hash`: the whole hash, or its first 8+ characters. */
function addIp(where: Where, hash: string, ip: string) {
  if (ip.length === 32) where.add(`${hash} = ?`, ip);
  else where.add(`substr(${hash}, 1, ?) = ?`, ip.length, ip);
}

/** A site filter on the page address `url`: the site itself and its subdomains. */
function addSite(where: Where, url: string, site: string) {
  const ref = `lower(${url})`;
  // instr() first: a cheap test that rules out most rows before the host is cut out. A leading dot
  // makes one LIKE match the site itself and its subdomains.
  where.add(`instr(${ref}, ?) > 0 AND '.' || ${hostSql(ref)} LIKE ?`, site, `%.${site}`);
}

/** Conditions on the request details in a meta JSON column, plus the owner/account/form/kind ones. */
function addFilters(where: Where, f: ActivityFilters, meta: string, owner: string, userId: string, formId: string, kind = "f.kind") {
  if (f.country) where.add(`json_extract(${meta}, '$.country') = ?`, f.country);
  if (f.ip) addIp(where, `json_extract(${meta}, '$.ipHash')`, f.ip);
  if (f.site) addSite(where, `json_extract(${meta}, '$.referrer')`, f.site);
  if (f.owner) {
    // An address means its whole inbox: the stored forms.owner_inbox key, or an account's own email. As a
    // list of form ids, so the owner_inbox and form indexes serve it rather than a scan of the window.
    // CROSS JOIN keeps SQLite's order: the (few) users first, then their forms by forms_user_idx.
    if (f.owner.indexOf("@") > 0) {
      where.add(
        `${formId} IN (SELECT id FROM forms WHERE owner_inbox = ? UNION SELECT fu.id FROM user uu CROSS JOIN forms fu ON fu.user_id = uu.id WHERE lower(uu.email) IN (?, ?))`,
        inboxKey(f.owner),
        f.owner,
        inboxKey(f.owner),
      );
    } else where.add(`${owner} LIKE ?`, `%@${f.owner.replace(/[%_]/g, "")}`);
  }
  if (f.account === "yes") where.add(`${userId} IS NOT NULL`);
  if (f.account === "no") where.add(`${userId} IS NULL`);
  if (f.form) where.add(`${formId} = ?`, f.form);
  if (f.kind) where.add(`${kind} = ?`, f.kind);
}

// ── Rows ───────────────────────────────────────────────────────────────────

export interface FormRowRaw {
  id: string;
  name: string;
  /** Rows read before lists existed, or by a query that doesn't select it, are forms. */
  kind?: FormKind | null;
  status: FormStatus;
  user_id: string | null;
  flagged_reason: string | null;
  created_at: number;
  owner: string | null;
  inbox: string | null;
}

export const formRef = (r: FormRowRaw): AdminFormRef => ({
  id: r.id,
  name: r.name,
  kind: r.kind ?? "form",
  status: r.status,
  owner: r.owner,
  // Stored for no-account forms (migration 0011); an account's email is keyed the same way here.
  inbox: r.inbox ?? (r.owner ? inboxKey(r.owner) : null),
  userId: r.user_id,
  flaggedReason: r.flagged_reason,
  createdAt: r.created_at,
});

/** A stored message's request details, or a test post's that opened an endpoint (EndpointOpener), as the console shows them. */
export function requestMeta(json: string | null): AdminRequestMeta | null {
  if (!json) return null;
  let meta: Partial<SubmissionMeta & EndpointOpener>;
  try {
    meta = JSON.parse(json) as Partial<SubmissionMeta & EndpointOpener>;
  } catch {
    return null;
  }
  return {
    ipHash: meta.ipHash ?? null,
    country: meta.country ?? null,
    userAgent: meta.userAgent ?? null,
    referrer: meta.referrer ?? null,
    site: siteOf(meta.referrer),
    spamReasons: meta.spamReasons ?? [],
    via: meta.special?._via ?? null,
    ...(meta.test === true ? { test: true as const } : {}),
  };
}

const OWNER = "lower(coalesce(u.email, f.owner_email))";
const FORM_COLUMNS = `f.id, f.name, f.kind, f.status, f.user_id, f.flagged_reason, f.created_at, ${OWNER} AS owner, f.owner_inbox AS inbox`;

// ── Submissions ────────────────────────────────────────────────────────────

/**
 * Newest first, `limit` at a time; `cursor` is the last id of the previous page. Without a form filter
 * the window always applies (default 24h); with one, the form's own index is used and the window is optional.
 */
export function submissionsQuery(db: D1Database, f: ActivityFilters, opts: { cursor?: string; limit: number; now: number; columns?: "feed" | "groups" }) {
  const where = new Where();
  if (!f.form && f.window === "30d" && scanFilter(f)) {
    throw new ApiError(422, "window_too_wide", "Country, IP hash, site and domain filters look back 7 days at most. Pick 7d or less, or filter by an inbox or form.");
  }
  if (!f.form || f.window) where.add("s.id >= ?", ulidFloor(opts.now - WINDOW_MS[f.window ?? "24h"]));
  if (opts.cursor) where.add("s.id < ?", opts.cursor);
  if (f.status) {
    if (!(SUBMISSION_STATUSES as readonly string[]).includes(f.status)) throw new ApiError(422, "validation_failed", `status: one of ${SUBMISSION_STATUSES.join(", ")}`);
    where.add("s.status = ?", f.status);
  }
  addFilters(where, f, "s.meta", OWNER, "f.user_id", "s.form_id");
  const columns =
    opts.columns === "groups"
      ? `s.form_id AS formId, ${OWNER} AS owner, f.owner_inbox AS inbox, json_extract(s.meta, '$.ipHash') AS ip, json_extract(s.meta, '$.country') AS country, json_extract(s.meta, '$.referrer') AS referrer,
         s.status AS status, CASE WHEN s.status = 'held' OR length(s.data) > ${MESSAGE_DATA_BYTES} THEN NULL ELSE s.data END AS data, json_extract(s.meta, '$.spamReasons') AS reasons`
      : `s.id AS sid, s.created_at AS screated, s.status AS sstatus, s.spam_score AS score, s.meta AS meta, s.data AS data, ${FORM_COLUMNS}`;
  return db
    .prepare(
      `SELECT ${columns}
       FROM submissions s JOIN forms f ON f.id = s.form_id LEFT JOIN user u ON u.id = f.user_id
       WHERE ${where} ORDER BY s.id DESC LIMIT ?`,
    )
    .bind(...where.params, opts.limit);
}

// ── Sign-ups ───────────────────────────────────────────────────────────────

export const LIST_STATUSES = FORM_STATUSES;

/**
 * Sign-ups to lists, newest first, `limit` at a time; `cursor` is the last id of the previous page. Like
 * submissions, a time window is a range on the primary key (ULIDs). Only what a sign-up keeps about the
 * request is read: its page (cut to the hostname here), IP hash and the names of its extra fields, never
 * the address, name or anything typed. `status` is the list's. Sign-ups keep no country, so that filter is refused.
 */
export function signUpsQuery(db: D1Database, f: ActivityFilters, opts: { cursor?: string; limit: number; now: number; columns?: "feed" | "groups" }) {
  if (f.country) throw new ApiError(422, "validation_failed", "Sign-ups keep no country. Take the country filter off to see them.");
  if (!f.form && f.window === "30d" && scanFilter(f)) {
    throw new ApiError(422, "window_too_wide", "IP hash, site and domain filters look back 7 days at most. Pick 7d or less, or filter by an inbox or list.");
  }
  const where = new Where();
  where.add("p.id >= ?", ulidFloor(opts.now - WINDOW_MS[f.window ?? "24h"]));
  if (opts.cursor) where.add("p.id < ?", opts.cursor);
  if (f.status) {
    if (!(LIST_STATUSES as readonly string[]).includes(f.status)) throw new ApiError(422, "validation_failed", `status: one of ${LIST_STATUSES.join(", ")}`);
    where.add("f.status = ?", f.status);
  }
  if (f.ip) addIp(where, "p.ip_hash", f.ip);
  if (f.site) addSite(where, "p.source", f.site);
  addFilters(where, { owner: f.owner, account: f.account, form: f.form }, "NULL", OWNER, "f.user_id", "p.list_id");
  const columns =
    opts.columns === "groups"
      ? `p.list_id AS listId, ${OWNER} AS owner, p.ip_hash AS ip, ${hostSql("p.source")} AS site`
      : `p.id AS pid, p.created_at AS pcreated, p.position, p.ip_hash AS ip, ${hostSql("p.source")} AS site,
         (SELECT json_group_array(j.key) FROM json_each(p.fields) j) AS fieldNames, ${FORM_COLUMNS}`;
  return db
    .prepare(
      `SELECT ${columns}
       FROM subscribers p JOIN forms f ON f.id = p.list_id LEFT JOIN user u ON u.id = f.user_id
       WHERE ${where} ORDER BY p.id DESC LIMIT ?`,
    )
    .bind(...where.params, opts.limit);
}

/** Field names from a sign-up's `json_group_array` of its keys; never their values. */
export function fieldNames(json: string | null): string[] {
  try {
    const names: unknown = json ? JSON.parse(json) : [];
    return Array.isArray(names) ? names.filter((n): n is string => typeof n === "string") : [];
  } catch {
    return [];
  }
}

// ── Forms ──────────────────────────────────────────────────────────────────

/** Each new-forms row counts its submissions up to this, shown as "100+": a flood form's count past that changes nothing. */
export const FORM_COUNT_CAP = 100;

/**
 * Forms and lists created in the window, newest first, each with the request that created it (its first
 * submission, read through the form's index, or with none, the test post that opened it, kept on the form
 * as FormSettings.opener). A list has no submissions: its first sign-up stands in, with
 * the page it came from and its IP hash only (never the address), so site and IP filters and the offender
 * groups cover new lists too. `cursor` is `createdAt.id` of the last row.
 * `guard` restricts to what the bulk action may touch: no-account forms and lists still waiting for confirmation.
 */
export function formsQuery(db: D1Database, f: ActivityFilters, opts: { cursor?: string; limit: number; now: number; guard?: boolean; columns?: "feed" | "groups" }) {
  const inner = new Where();
  inner.add("f.created_at >= ?", opts.now - WINDOW_MS[f.window ?? "24h"]);
  if (opts.cursor) {
    const [at, id] = opts.cursor.split(".");
    if (!at || !id || !/^\d+$/.test(at)) throw new ApiError(422, "validation_failed", "cursor: not one of ours");
    inner.add("(f.created_at < ? OR (f.created_at = ? AND f.id < ?))", Number(at), Number(at), id);
  }
  if (f.status) {
    if (!(FORM_STATUSES as readonly string[]).includes(f.status)) throw new ApiError(422, "validation_failed", `status: one of ${FORM_STATUSES.join(", ")}`);
    inner.add("f.status = ?", f.status);
  }
  if (opts.guard) inner.add("f.user_id IS NULL AND f.status = 'pending_confirmation'");
  // Owner, account, form and kind filters don't need the first submission, so they narrow the CTE itself.
  addFilters(inner, { owner: f.owner, account: f.account, form: f.form, kind: f.kind }, "NULL", OWNER, "f.user_id", "f.id");
  const outer = new Where();
  addFilters(outer, { country: f.country, ip: f.ip, site: f.site }, "first", "owner", "user_id", "id");
  const columns =
    opts.columns === "groups"
      ? "id, kind, status, user_id, owner, inbox, json_extract(first, '$.ipHash') AS ip, json_extract(first, '$.country') AS country, json_extract(first, '$.referrer') AS referrer"
      : `*, (SELECT count(*) FROM (SELECT 1 FROM submissions s WHERE s.form_id = c.id LIMIT ${FORM_COUNT_CAP})) AS submissions`;
  return db
    .prepare(
      `WITH c AS MATERIALIZED (
         SELECT ${FORM_COLUMNS}, f.subscriber_count AS people, CASE WHEN f.owner_email IS NULL THEN 'dashboard' ELSE 'address' END AS made_via,
                CASE WHEN f.kind = 'list'
                  THEN (SELECT json_object('referrer', p.source, 'ipHash', p.ip_hash) FROM subscribers p WHERE p.list_id = f.id ORDER BY p.position LIMIT 1)
                  ELSE coalesce((SELECT s.meta FROM submissions s WHERE s.form_id = f.id ORDER BY s.id LIMIT 1), json_extract(f.settings, '$.opener')) END AS first
         FROM forms f LEFT JOIN user u ON u.id = f.user_id WHERE ${inner}
       )
       SELECT ${columns} FROM c WHERE ${outer} ORDER BY created_at DESC, id DESC LIMIT ?`,
    )
    .bind(...inner.params, ...outer.params, opts.limit);
}

// ── Grouping ───────────────────────────────────────────────────────────────

export function topGroups<T>(rows: T[], keyOf: (row: T) => string | null | undefined, opts: { top?: number; extra?: (rows: T[]) => Partial<OffenderGroup> } = {}): OffenderGroup[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }
  return [...groups]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, opts.top ?? 8)
    .map(([key, list]) => ({ key, count: list.length, ...opts.extra?.(list) }));
}

/** The domain an address is on, as its inbox key has it: lowercased, without trailing dots. */
export const emailDomain = (email: string) => {
  const key = inboxKey(email);
  return key.slice(key.lastIndexOf("@") + 1);
};

/**
 * The site a referrer names: its host, lowercased (ASCII only, like SQL's lower()), without userinfo, port
 * or trailing dots, reading a backslash as a slash the way browsers do. Plain string steps rather than the
 * URL parser, so hostSql() can do exactly the same in a query; the admin tests check the two agree.
 */
export function siteOf(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  const ref = referrer.replace(/^ +| +$/g, "").replace(/[A-Z]/g, (c) => c.toLowerCase()).replaceAll("\\", "/");
  if (!ref.startsWith("http:") && !ref.startsWith("https:")) return null;
  const auth = ref.slice(ref.indexOf(":") + 1).replace(/^\/+/, "").split(/[/?#]/)[0]!;
  const host = auth.slice(auth.lastIndexOf("@") + 1).split(":")[0]!.replace(/\.+$/, "");
  return host || null;
}
