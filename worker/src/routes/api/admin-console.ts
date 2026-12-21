import type {
  AdminFormDetailDto,
  AdminFormListItem,
  AdminListListItem,
  AdminListActivity,
  AdminNewFormItem,
  AdminNowDto,
  AdminOffendersDto,
  AdminRefusedDto,
  AdminReportDto,
  AdminSignUpItem,
  AdminSubmissionContents,
  AdminSubmissionItem,
  AdminUserDetailDto,
  AdminUserListItem,
  BulkDisablePreviewDto,
  BulkDisableResultDto,
  FormKind,
  FormStatus,
  MadeVia,
  NowMetric,
  SubmissionMeta,
  SubmissionStatus,
} from "@sendm8/shared";
import { z } from "zod";
import { createRouter, requireAdmin } from "../../app";
import { getLimits } from "../../config";
import { listCap } from "../../lib/list-cap";
import {
  emailDomain,
  fieldNames,
  formRef,
  formsQuery,
  hostSql,
  isNarrowed,
  parseFilters,
  requestMeta,
  signUpsQuery,
  siteOf,
  submissionsQuery,
  topGroups,
  type FormRowRaw,
} from "../../admin/activity";
import { inboxKey, plusBase } from "../../lib/email-address";
import { messageKey, submissionContents } from "../../admin/contents";
import { getDb } from "../../db/client";
import { forms } from "../../db/schema";
import { deleteSubmissionFiles, submissionsWithFiles } from "../../files/storage";
import { ApiError, notFound, readJson } from "../../lib/api-error";
import { FORM_ID_PATTERN, ulidFloor } from "../../lib/ids";
import { withQueryBudget } from "../../lib/query-budget";
import { newEndpointsPause, setNewEndpointsPause } from "../../lib/switches";
import { dayKey, hourKey, monthStartKey } from "../../lib/time";
import { LOAD_SHED_SCOPE } from "../../lib/usage";
import { refusedCounts } from "../../pipeline/refusals";
import { REFUSED_FIELD_SCOPE } from "../../pipeline/list-watch";
import { watchFieldName } from "../../pipeline/spam";
import { and, eq, isNull } from "drizzle-orm";

/**
 * The admin console's API: what's happening now, the activity feeds, forms and users to look up, the
 * emergency switch and the bulk action. Mounted under /api/admin, behind requireAdmin (here as well as
 * on the parent router, so it stays guarded wherever it's mounted).
 */
export const adminConsoleRoutes = createRouter();
adminConsoleRoutes.use("*", requireAdmin);

const HOUR = 3_600_000;
const DAY = 86_400_000;
const PAGE = 50;

const pageSize = (value: string | undefined, max = 100) => Math.min(max, Math.max(1, Number(value) || PAGE));

// ── Now ────────────────────────────────────────────────────────────────────

/**
 * "Is something wrong right now?": the last hour and the last 24 hours against the 7 days before that.
 * System emails are only counted per UTC day, so they compare today so far with the daily average.
 */
adminConsoleRoutes.get("/now", async (c) => {
  const now = Date.now();
  const hour = now - HOUR;
  const day = now - DAY;
  const base = now - 8 * DAY;
  const today = dayKey(now);
  const db = c.env.DB;
  type Row = Record<string, number | null>;
  const limits = getLimits(c.env);
  const hourStart = Math.floor(now / HOUR) * HOUR;
  const [formsRow, subsRow, emailRows, confRow, shedRow, openRow, hourRow, inboxRows, signUpsRow] = (
    await db.batch([
      db
        .prepare(
          // Forms and lists apart, each with its no-account share: k = kind, n = no account.
          `SELECT sum(created_at >= ?1 AND k) AS h, sum(created_at >= ?2 AND k) AS d, sum(created_at < ?2 AND k) AS b,
                  sum(created_at >= ?1 AND k AND n) AS hn, sum(created_at >= ?2 AND k AND n) AS dn, sum(created_at < ?2 AND k AND n) AS bn,
                  sum(created_at >= ?1 AND NOT k) AS lh, sum(created_at >= ?2 AND NOT k) AS ld, sum(created_at < ?2 AND NOT k) AS lb,
                  sum(created_at >= ?1 AND NOT k AND n) AS lhn, sum(created_at >= ?2 AND NOT k AND n) AS ldn, sum(created_at < ?2 AND NOT k AND n) AS lbn
           FROM (SELECT created_at, kind = 'form' AS k, user_id IS NULL AS n FROM forms WHERE created_at >= ?3)`,
        )
        .bind(hour, day, base),
      db
        .prepare(
          `SELECT sum(id >= ?1) AS h, sum(id >= ?2) AS d, sum(id < ?2) AS b,
                  sum(id >= ?1 AND status = 'spam') AS hs, sum(id >= ?2 AND status = 'spam') AS ds, sum(id < ?2 AND status = 'spam') AS bs
           FROM submissions WHERE id >= ?3`,
        )
        .bind(ulidFloor(hour), ulidFloor(day), ulidFloor(base)),
      db
        .prepare(
          // Every system email, instant notifications included, is counted once here; user_email is a per-user
          // cap on the same sends, so adding it would count each notification twice.
          `SELECT day, sum(emails) AS emails FROM usage_daily
           WHERE scope = 'system_email' AND scope_id = 'all' AND day >= ?1 GROUP BY day`,
        )
        .bind(dayKey(now - 7 * DAY)),
      // Each address keeps only its latest send time, so older sends are undercounted: a floor, not a total.
      db
        .prepare(`SELECT sum(token_sent_at >= ?1) AS h, sum(token_sent_at >= ?2) AS d, sum(token_sent_at < ?2) AS b FROM email_addresses WHERE token_sent_at >= ?3`)
        .bind(hour, day, base),
      db.prepare(`SELECT emails AS level FROM usage_daily WHERE scope = ?1 AND scope_id = 'all' AND day = ?2`).bind(LOAD_SHED_SCOPE, today),
      db.prepare(`SELECT (SELECT count(*) FROM abuse_reports WHERE resolved_at IS NULL) AS reports, (SELECT count(*) FROM error_groups WHERE resolved_at IS NULL) AS errors`),
      // The submit path's own counter (pipeline/zero-signup.ts), so this shows what it enforces.
      db.prepare(`SELECT emails AS opened FROM usage_daily WHERE scope = 'zero_signup_hour' AND scope_id = 'all' AND day = ?1`).bind(hourKey(now)),
      // One row per inbox sent a confirmation today: a few dozen at most, since system email is capped per day.
      db.prepare(`SELECT scope_id AS inbox, emails AS sent FROM usage_daily WHERE scope = 'confirm_inbox' AND day = ?1 AND emails > 0 ORDER BY emails DESC, scope_id LIMIT 5`).bind(today),
      // Sign-ups to every list, by their time-ordered ids, like submissions: a list being filled shows here first.
      db.prepare(`SELECT sum(id >= ?1) AS h, sum(id >= ?2) AS d, sum(id < ?2) AS b FROM subscribers WHERE id >= ?3`).bind(ulidFloor(hour), ulidFloor(day), ulidFloor(base)),
    ])
  ).map((r) => r.results as Row[]) as [Row[], Row[], Row[], Row[], Row[], Row[], Row[], Row[], Row[]];
  const n = (v: number | null | undefined) => Number(v) || 0;
  const per = (total: number, unit: "hour" | "day") => Math.round((total / (unit === "hour" ? 7 * 24 : 7)) * 10) / 10;
  const f = formsRow[0] ?? {};
  const s = subsRow[0] ?? {};
  const cf = confRow[0] ?? {};
  const su = signUpsRow[0] ?? {};
  const emailsToday = n(emailRows.find((r) => String(r.day) === today)?.emails);
  const emailsBefore = emailRows.filter((r) => String(r.day) !== today).reduce((t, r) => t + n(r.emails), 0);

  // Three rows of three: forms, lists, then the rest. Lists share the forms' allowances (the hourly cap
  // below counts both), but each is counted apart here so a flood of one doesn't hide in the other.
  const metrics: NowMetric[] = [
    { key: "forms", label: "New forms", hour: n(f.h), day: n(f.d), hourNormal: per(n(f.b), "hour"), dayNormal: per(n(f.b), "day") },
    { key: "formsNoAccount", label: "New no-account forms", hour: n(f.hn), day: n(f.dn), hourNormal: per(n(f.bn), "hour"), dayNormal: per(n(f.bn), "day") },
    { key: "submissions", label: "Submissions stored", hour: n(s.h), day: n(s.d), hourNormal: per(n(s.b), "hour"), dayNormal: per(n(s.b), "day") },
    { key: "lists", label: "New lists", hour: n(f.lh), day: n(f.ld), hourNormal: per(n(f.lb), "hour"), dayNormal: per(n(f.lb), "day") },
    { key: "listsNoAccount", label: "New no-account lists", hour: n(f.lhn), day: n(f.ldn), hourNormal: per(n(f.lbn), "hour"), dayNormal: per(n(f.lbn), "day") },
    { key: "signUps", label: "List sign-ups", hour: n(su.h), day: n(su.d), hourNormal: per(n(su.b), "hour"), dayNormal: per(n(su.b), "day") },
    { key: "spam", label: "Spam stored", hour: n(s.hs), day: n(s.ds), hourNormal: per(n(s.bs), "hour"), dayNormal: per(n(s.bs), "day") },
    { key: "confirmations", label: "Addresses sent a confirmation", hour: n(cf.h), day: n(cf.d), hourNormal: per(n(cf.b), "hour"), dayNormal: per(n(cf.b), "day") },
    { key: "emails", label: "System emails", hour: null, day: emailsToday, hourNormal: null, dayNormal: per(emailsBefore, "day"), dayLabel: "today so far (UTC)" },
  ];
  const data: AdminNowDto = {
    at: now,
    metrics,
    pause: await newEndpointsPause(c.env),
    shedding: n(shedRow[0]?.level) > 0,
    hourlyCap: {
      opened: n(hourRow[0]?.opened),
      cap: limits.zeroSignupFormsPerHour,
      warnAt: Math.floor(limits.zeroSignupFormsPerHour / 2),
      hourStart,
      pausedUntil: n(hourRow[0]?.opened) >= limits.zeroSignupFormsPerHour ? hourStart + HOUR : null,
    },
    confirmInboxes: (inboxRows as unknown as { inbox: string; sent: number }[]).map((r) => ({ inbox: r.inbox, sent: n(r.sent) })),
    confirmInboxCap: limits.confirmationEmailsPerInboxPerDay,
    openReports: n(openRow[0]?.reports),
    openErrors: n(openRow[0]?.errors),
  };
  return c.json({ data });
});

// ── Refused submissions ────────────────────────────────────────────────────

/** Refused submissions per error code and day for the last 14 days, browser and script apart (pipeline/refusals.ts). */
adminConsoleRoutes.get("/refused", async (c) => {
  const data: AdminRefusedDto = await refusedCounts(c.env);
  return c.json({ data });
});

// ── Emergency switch ───────────────────────────────────────────────────────

adminConsoleRoutes.put("/switches/new-endpoints", async (c) => {
  const input = await readJson(c.req.raw, z.object({ on: z.boolean(), reason: z.string().trim().max(200).optional() }));
  const data = await setNewEndpointsPause(c.env, input.on, { reason: input.reason || null, by: c.get("user").email });
  return c.json({ data });
});

// ── Activity ───────────────────────────────────────────────────────────────

type SubmissionRowRaw = FormRowRaw & { sid: string; screated: number; sstatus: SubmissionStatus; score: number; meta: string; data: string };

const parseReasons = (json: string | null): string[] | null => {
  try {
    const reasons: unknown = json ? JSON.parse(json) : null;
    return Array.isArray(reasons) ? reasons.filter((r): r is string => typeof r === "string") : null;
  } catch {
    return null;
  }
};

const parseMeta = (json: string | null): Partial<SubmissionMeta> | null => {
  try {
    return json ? (JSON.parse(json) as Partial<SubmissionMeta>) : null;
  } catch {
    return null;
  }
};

adminConsoleRoutes.get("/activity/submissions", async (c) => {
  const filters = parseFilters(c.req.query());
  const limit = pageSize(c.req.query("limit"));
  const cursor = c.req.query("cursor")?.slice(0, 40) || undefined;
  const { results } = await submissionsQuery(c.env.DB, filters, { cursor, limit: limit + 1, now: Date.now() }).all<SubmissionRowRaw>();
  const rows = results.slice(0, limit);
  const data: AdminSubmissionItem[] = rows.map((r) => ({
    id: r.sid,
    createdAt: r.screated,
    status: r.sstatus,
    spamScore: r.score,
    contents: submissionContents(r.data, parseMeta(r.meta)),
    meta: requestMeta(r.meta)!,
    form: formRef(r),
  }));
  return c.json({ data, nextCursor: results.length > limit ? rows[rows.length - 1]!.sid : null });
});

type NewFormRowRaw = FormRowRaw & { first: string | null; submissions: number; people: number; made_via: MadeVia };

adminConsoleRoutes.get("/activity/forms", async (c) => {
  const filters = parseFilters(c.req.query());
  const limit = pageSize(c.req.query("limit"));
  const cursor = c.req.query("cursor")?.slice(0, 60) || undefined;
  const { results } = await formsQuery(c.env.DB, filters, { cursor, limit: limit + 1, now: Date.now() }).all<NewFormRowRaw>();
  const rows = results.slice(0, limit);
  const data: AdminNewFormItem[] = rows.map((r) => ({
    form: formRef(r),
    submissions: r.submissions,
    people: r.kind === "list" ? r.people : null,
    first: requestMeta(r.first),
    madeVia: r.made_via,
  }));
  const last = rows[rows.length - 1];
  return c.json({ data, nextCursor: results.length > limit && last ? `${last.created_at}.${last.id}` : null });
});

type SignUpRowRaw = FormRowRaw & { pid: string; pcreated: number; position: number; ip: string | null; site: string | null; fieldNames: string | null };

/** Sign-ups to lists, newest first: when, the place, site, IP hash and field names. Never who signed up. */
adminConsoleRoutes.get("/activity/signups", async (c) => {
  const filters = parseFilters(c.req.query());
  const limit = pageSize(c.req.query("limit"));
  const cursor = c.req.query("cursor")?.slice(0, 40) || undefined;
  const { results } = await signUpsQuery(c.env.DB, filters, { cursor, limit: limit + 1, now: Date.now() }).all<SignUpRowRaw>();
  const rows = results.slice(0, limit);
  const data: AdminSignUpItem[] = rows.map((r) => ({
    id: r.pid,
    createdAt: r.pcreated,
    position: r.position,
    ipHash: r.ip,
    site: r.site,
    fields: fieldNames(r.fieldNames),
    list: formRef({ ...r, kind: "list" }),
  }));
  return c.json({ data, nextCursor: results.length > limit ? rows[rows.length - 1]!.pid : null });
});

/** How many rows the offender groups are worked out from. Past this the groups are of the newest rows only. */
const GROUP_FORMS = 5000;
const GROUP_SUBMISSIONS = 10000;
const GROUP_SIGN_UPS = 10000;

adminConsoleRoutes.get("/activity/offenders", async (c) => {
  const filters = parseFilters(c.req.query());
  filters.window ??= "24h";
  const now = Date.now();
  type FormGroupRow = { id: string; status: FormStatus; user_id: string | null; owner: string | null; inbox: string | null; ip: string | null; country: string | null; referrer: string | null };
  type SubGroupRow = { formId: string; owner: string | null; ip: string | null; country: string | null; referrer: string | null; status: string; data: string | null; reasons: string | null };
  type SignUpGroupRow = { listId: string; owner: string | null; ip: string | null; site: string | null };
  // Sign-ups keep no country, and a "forms only" view has none: their groups are left empty then.
  const withSignUps = !filters.country && filters.kind !== "form";
  const [formRows, subRows, signUpRows] = (await c.env.DB.batch([
    formsQuery(c.env.DB, filters, { limit: GROUP_FORMS, now, columns: "groups" }),
    submissionsQuery(c.env.DB, { ...filters, status: filters.status && ["ok", "spam", "held", "pending_challenge"].includes(filters.status) ? filters.status : undefined }, { limit: GROUP_SUBMISSIONS, now, columns: "groups" }),
    ...(withSignUps ? [signUpsQuery(c.env.DB, { ...filters, status: undefined }, { limit: GROUP_SIGN_UPS, now, columns: "groups" })] : []),
  ])) as [D1Result<FormGroupRow>, D1Result<SubGroupRow>, D1Result<SignUpGroupRow> | undefined];
  const fr = formRows.results;
  const sr = subRows.results;
  const pr = signUpRows?.results ?? [];
  const listOwners = new Map(pr.map((r) => [r.listId, r.owner]));
  const unconfirmed = (list: FormGroupRow[]) => ({ unconfirmed: list.filter((r) => !r.user_id && r.status === "pending_confirmation").length });
  const owners = new Map(sr.map((r) => [r.formId, r.owner]));
  const data: AdminOffendersDto = {
    window: filters.window,
    forms: {
      total: fr.length,
      capped: fr.length === GROUP_FORMS,
      inbox: topGroups(fr, (r) => r.inbox ?? (r.owner ? inboxKey(r.owner) : null), { extra: unconfirmed }),
      domain: topGroups(fr, (r) => (r.owner ? emailDomain(r.owner) : null), { extra: unconfirmed }),
      ip: topGroups(fr, (r) => r.ip, { extra: unconfirmed }),
      country: topGroups(fr, (r) => r.country, { extra: unconfirmed }),
      site: topGroups(fr, (r) => siteOf(r.referrer), { extra: unconfirmed }),
    },
    submissions: {
      total: sr.length,
      capped: sr.length === GROUP_SUBMISSIONS,
      ip: topGroups(sr, (r) => r.ip),
      country: topGroups(sr, (r) => r.country),
      site: topGroups(sr, (r) => siteOf(r.referrer)),
      form: topGroups(sr, (r) => r.formId).map((g) => ({ ...g, label: owners.get(g.key) ?? undefined })),
      message: topGroups(sr, (r) => messageKey(r.data, r.status, parseReasons(r.reasons))),
    },
    signUps: {
      total: pr.length,
      capped: pr.length === GROUP_SIGN_UPS,
      ip: topGroups(pr, (r) => r.ip),
      site: topGroups(pr, (r) => r.site),
      list: topGroups(pr, (r) => r.listId).map((g) => ({ ...g, label: listOwners.get(g.key) ?? undefined })),
    },
  };
  return c.json({ data });
});

/**
 * One submission in full: every value uncut. Sensitive values (passwords, card numbers…) stay withheld
 * unless `reveal=1`, which the console sends only when the admin taps "Show" on one.
 */
adminConsoleRoutes.get("/submissions/:id/contents", async (c) => {
  const row = await c.env.DB.prepare(`SELECT data, meta FROM submissions WHERE id = ?1`).bind(c.req.param("id").slice(0, 40)).first<{ data: string; meta: string }>();
  if (!row) throw notFound("Submission");
  const data: AdminSubmissionContents = submissionContents(row.data, parseMeta(row.meta), { full: true, reveal: c.req.query("reveal") === "1" });
  return c.json({ data });
});

// ── Bulk disable ───────────────────────────────────────────────────────────

/** Most forms one request disables: a select plus updates in chunks, well inside D1's per-request query cap. */
const BULK_PER_REQUEST = 500;
/** Ids per UPDATE: D1 allows 100 bound parameters a statement, and the reason takes one. */
const BULK_CHUNK = 90;
const BULK_PREVIEW_CAP = 5000;

function bulkFilters(query: Record<string, string>) {
  const filters = parseFilters(query);
  // The window alone would sweep up every new endpoint, honest ones included.
  if (!isNarrowed(filters)) throw new ApiError(422, "filter_required", "Narrow it down first: an owner inbox or domain, an IP hash, a country or a site.");
  filters.window ??= "24h";
  return { ...filters, status: undefined, account: "no" as const };
}

adminConsoleRoutes.get("/bulk/preview", async (c) => {
  const filters = bulkFilters(c.req.query());
  const now = Date.now();
  type Raw = FormRowRaw & { first: string | null };
  const [all, sample] = (await c.env.DB.batch([
    formsQuery(c.env.DB, { ...filters, account: undefined }, { limit: BULK_PREVIEW_CAP, now, columns: "groups" }),
    formsQuery(c.env.DB, filters, { limit: 20, now, guard: true }),
  ])) as [D1Result<{ kind: FormKind; status: FormStatus; user_id: string | null }>, D1Result<Raw>];
  const rows = all.results;
  const waiting = rows.filter((r) => !r.user_id && r.status === "pending_confirmation");
  const matching = waiting.length;
  const inAccount = rows.filter((r) => r.user_id).length;
  const disabled = rows.filter((r) => !r.user_id && r.status === "disabled").length;
  const data: BulkDisablePreviewDto = {
    matching,
    matchingLists: waiting.filter((r) => r.kind === "list").length,
    capped: rows.length === BULK_PREVIEW_CAP,
    skipped: rows.length - matching,
    inAccount,
    disabled,
    confirmed: rows.length - matching - inAccount - disabled,
    sample: sample.results.map(formRef),
    perRequest: BULK_PER_REQUEST,
  };
  return c.json({ data });
});

adminConsoleRoutes.post("/bulk/disable", async (c) => {
  const input = await readJson(c.req.raw, z.object({ filters: z.record(z.string(), z.string()), reason: z.string().trim().min(1).max(200) }));
  const filters = bulkFilters(input.filters);
  // The session check before this route has already used a few queries.
  const budget = withQueryBudget(c.env, getLimits(c.env).queriesPerInvocation, 5);
  const db = budget.env.DB;
  const { results } = await formsQuery(db, filters, { limit: BULK_PER_REQUEST + 1, now: Date.now(), guard: true, columns: "groups" }).all<{ id: string }>();
  const ids = results.slice(0, BULK_PER_REQUEST).map((r) => r.id);
  const statements: D1PreparedStatement[] = [];
  for (let i = 0; i < ids.length && budget.has(statements.length + 1); i += BULK_CHUNK) {
    const chunk = ids.slice(i, i + BULK_CHUNK);
    // The guard is repeated in the UPDATE itself, so a form claimed or confirmed since the select is left alone.
    statements.push(
      db
        .prepare(
          `UPDATE forms SET status = 'disabled', flagged_reason = ? WHERE id IN (${chunk.map(() => "?").join(", ")}) AND user_id IS NULL AND status = 'pending_confirmation'`,
        )
        .bind(`bulk: ${input.reason}`, ...chunk),
    );
  }
  const done = statements.length ? await db.batch(statements) : [];
  const disabled = done.reduce((total, r) => total + (r.meta.changes ?? 0), 0);
  const data: BulkDisableResultDto = { disabled, more: results.length > BULK_PER_REQUEST || statements.length * BULK_CHUNK < ids.length };
  return c.json({ data });
});

// ── Forms ──────────────────────────────────────────────────────────────────

/** How many recent submissions a forms search by site looks through. */
const SITE_SEARCH_ROWS = 20_000;

const likeEscape = (v: string) => v.replace(/[!%_]/g, (ch) => `!${ch}`);

/** SQL: a list's newest sign-up (the highest place, through the list's position index); null for a form. */
const LAST_SIGN_UP = `(CASE WHEN f.kind = 'list' THEN (SELECT p.created_at FROM subscribers p WHERE p.list_id = f.id ORDER BY p.position DESC LIMIT 1) END)`;

/** People and the newest sign-up, for a list's row; nulls for a form's. */
const listFigures = (r: { kind?: FormKind | null; people: number; lastSignUp: number | null }) =>
  r.kind === "list" ? { people: r.people, lastSignUpAt: r.lastSignUp } : { people: null, lastSignUpAt: null };

/**
 * The search box on the Forms and Lists tabs: an id, an owner address (its whole inbox), a name, an allowed
 * site, or a hostname. A hostname also finds forms posted to from it and lists signed up to from it, among
 * the newest SITE_SEARCH_ROWS submissions and sign-ups of the last 30 days, so each scan has a ceiling. Only
 * the scans the tab needs are run: `kind` "form" skips the sign-ups, "list" the submissions.
 */
function addSearch(where: string[], params: unknown[], q: string, now: number, kind?: FormKind) {
  if (FORM_ID_PATTERN.test(q)) {
    where.push("f.id = ?");
    params.push(q);
    return;
  }
  const like = `%${likeEscape(q)}%`;
  const parts = ["lower(coalesce(u.email, f.owner_email)) LIKE ? ESCAPE '!'", "lower(f.name) LIKE ? ESCAPE '!'", "lower(f.allowed_origins) LIKE ? ESCAPE '!'"];
  params.push(like, like, like);
  // An address also finds every other spelling of its inbox (+tags, Gmail dots).
  if (q.indexOf("@") > 0) {
    parts.push("f.owner_inbox = ?");
    params.push(inboxKey(q));
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(q)) {
    if (kind !== "list") {
      parts.push(`f.id IN (SELECT form_id FROM (SELECT form_id, meta FROM submissions WHERE id >= ? ORDER BY id DESC LIMIT ${SITE_SEARCH_ROWS}) WHERE instr(lower(json_extract(meta, '$.referrer')), ?) > 0)`);
      params.push(ulidFloor(now - 30 * DAY), q);
    }
    if (kind !== "form") {
      parts.push(`f.id IN (SELECT list_id FROM (SELECT list_id, source FROM subscribers WHERE id >= ? ORDER BY id DESC LIMIT ${SITE_SEARCH_ROWS}) WHERE instr(lower(source), ?) > 0)`);
      params.push(ulidFloor(now - 30 * DAY), q);
    }
  }
  where.push(`(${parts.join(" OR ")})`);
}

/** Status and account filters, shared by the Forms and Lists tabs. */
function addStatusAccount(where: string[], params: unknown[], status: string | undefined, account: string | undefined) {
  if (status) {
    where.push("f.status = ?");
    params.push(status);
  }
  if (account === "yes") where.push("f.user_id IS NOT NULL");
  if (account === "no") where.push("f.user_id IS NULL");
}

adminConsoleRoutes.get("/forms", async (c) => {
  // The id as typed (ids are mixed case); emails and names are matched lowercased.
  const raw = (c.req.query("q") ?? "").trim().slice(0, 200);
  const q = raw.toLowerCase();
  const kind = c.req.query("kind");
  if (kind && kind !== "form" && kind !== "list") throw new ApiError(422, "validation_failed", "kind: form or list");
  const cursor = c.req.query("cursor");
  const limit = pageSize(c.req.query("limit"));
  const now = Date.now();
  const where: string[] = [];
  const params: unknown[] = [];
  if (q) addSearch(where, params, q, now, kind as FormKind | undefined);
  addStatusAccount(where, params, c.req.query("status"), c.req.query("account"));
  if (kind) {
    where.push("f.kind = ?");
    params.push(kind);
  }
  if (cursor) {
    const [at, id] = cursor.split(".");
    where.push("(f.created_at < ? OR (f.created_at = ? AND f.id < ?))");
    params.push(Number(at) || 0, Number(at) || 0, id ?? "");
  }
  type Raw = FormRowRaw & { month: number; last: number | null; people: number; lastSignUp: number | null };
  const { results } = await c.env.DB.prepare(
    `SELECT f.id, f.name, f.kind, f.status, f.user_id, f.flagged_reason, f.created_at, lower(coalesce(u.email, f.owner_email)) AS owner, f.owner_inbox AS inbox,
            (SELECT coalesce(sum(submissions), 0) FROM usage_daily WHERE scope = 'form' AND scope_id = f.id AND day >= ?) AS month,
            (SELECT s.created_at FROM submissions s WHERE s.form_id = f.id ORDER BY s.id DESC LIMIT 1) AS last,
            f.subscriber_count AS people, ${LAST_SIGN_UP} AS lastSignUp
     FROM forms f LEFT JOIN user u ON u.id = f.user_id
     WHERE ${where.length ? where.join(" AND ") : "1"} ORDER BY f.created_at DESC, f.id DESC LIMIT ?`,
  )
    .bind(monthStartKey(now), ...params, limit + 1)
    .all<Raw>();
  const rows = results.slice(0, limit);
  const data: AdminFormListItem[] = rows.map((r) => ({ ...formRef(r), submissionsMonth: r.month, lastSubmissionAt: r.last, ...listFigures(r) }));
  const last = rows[rows.length - 1];
  return c.json({ data, nextCursor: results.length > limit && last ? `${last.created_at}.${last.id}` : null });
});

// ── Lists ──────────────────────────────────────────────────────────────────

/** How many of a list's newest sign-ups a row of the Lists tab reads for its sites and field names. */
const LIST_ROW_SAMPLE = 50;
const LIST_SORTS = { new: "f.created_at", people: "f.subscriber_count", week: "coalesce(r.d7, 0)" } as const;

/**
 * The Lists tab: lists only, each with its people against its cap, sign-ups in the last 24 hours and 7 days,
 * its newest sign-up, the sites its newest sign-ups came from and any field names worth a look. Sorted by
 * newest (`sort=new`), most people (`people`) or most sign-ups this week (`week`); `cursor` is `<value>.<id>`.
 *
 * Cost: the week's counts are one pass over the last 7 days of sign-ups (a primary-key range, like Right
 * now's), grouped by list; each row then reads its newest LIST_ROW_SAMPLE sign-ups through the list's
 * position index, and its refused field names from usage_daily's key. Lists are scanned from `forms`, which
 * is small, as the Forms tab does.
 */
adminConsoleRoutes.get("/lists", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 200).toLowerCase();
  const sort = (c.req.query("sort") ?? "new") as keyof typeof LIST_SORTS;
  if (!(sort in LIST_SORTS)) throw new ApiError(422, "validation_failed", "sort: new, people or week");
  const cursor = c.req.query("cursor");
  const limit = pageSize(c.req.query("limit"));
  const now = Date.now();
  const limits = getLimits(c.env);
  const where: string[] = ["f.kind = 'list'"];
  const params: unknown[] = [];
  if (q) addSearch(where, params, q, now, "list");
  addStatusAccount(where, params, c.req.query("status"), c.req.query("account"));
  const by = LIST_SORTS[sort];
  if (cursor) {
    const at = cursor.lastIndexOf(".");
    const value = Number(cursor.slice(0, at));
    if (at < 1 || !Number.isFinite(value)) throw new ApiError(422, "validation_failed", "cursor: not one of ours");
    where.push(`(${by} < ? OR (${by} = ? AND f.id < ?))`);
    params.push(value, value, cursor.slice(at + 1));
  }
  const sample = `SELECT p.source, p.fields FROM subscribers p WHERE p.list_id = f.id ORDER BY p.position DESC LIMIT ${LIST_ROW_SAMPLE}`;
  type Raw = FormRowRaw & { people: number; d1: number; d7: number; lastSignUp: number | null; sites: string | null; fields: string | null; refused: string | null };
  // The page is picked first; the sampled sites, field names and refused names then run for its rows
  // only. Left in one SELECT, SQLite works them out for every list before it sorts.
  const { results } = await c.env.DB.prepare(
    `WITH r AS MATERIALIZED (SELECT list_id, count(*) AS d7, sum(id >= ?) AS d1 FROM subscribers WHERE id >= ? GROUP BY list_id),
     pg AS MATERIALIZED (
       SELECT f.id, f.name, f.kind, f.status, f.user_id, f.flagged_reason, f.created_at, lower(coalesce(u.email, f.owner_email)) AS owner, f.owner_inbox AS inbox,
              f.subscriber_count AS people, coalesce(r.d1, 0) AS d1, coalesce(r.d7, 0) AS d7, ${by} AS sortValue
       FROM forms f LEFT JOIN user u ON u.id = f.user_id LEFT JOIN r ON r.list_id = f.id
       WHERE ${where.join(" AND ")} ORDER BY ${by} DESC, f.id DESC LIMIT ?)
     SELECT f.*, ${LAST_SIGN_UP} AS lastSignUp,
            (SELECT json_group_array(json_array(site, n)) FROM (
               SELECT site, count(*) AS n FROM (SELECT ${hostSql("s.source")} AS site FROM (${sample}) s) WHERE site IS NOT NULL GROUP BY site ORDER BY n DESC, site
             )) AS sites,
            (SELECT json_group_array(DISTINCT j.key) FROM (${sample}) s, json_each(s.fields) j) AS fields,
            (SELECT json_group_array(DISTINCT substr(scope_id, length(f.id) + 2)) FROM usage_daily
               WHERE scope = ? AND scope_id >= f.id || ':' AND scope_id < f.id || ';' AND day >= ?) AS refused
     FROM pg f ORDER BY f.sortValue DESC, f.id DESC`,
  )
    // Every placeholder is a plain "?", bound in the order it appears.
    .bind(ulidFloor(now - DAY), ulidFloor(now - 7 * DAY), ...params, limit + 1, REFUSED_FIELD_SCOPE, dayKey(now - 30 * DAY))
    .all<Raw>();
  const rows = results.slice(0, limit);
  const json = <T>(value: string | null, fallback: T): T => {
    try {
      return value ? (JSON.parse(value) as T) : fallback;
    } catch {
      return fallback;
    }
  };
  const data: AdminListListItem[] = rows.map((r) => {
    const sites = json<[string, number][]>(r.sites, []);
    return {
      ...formRef({ ...r, kind: "list" }),
      people: r.people,
      cap: listCap(limits, { userId: r.user_id, status: r.status }),
      signUps24h: Number(r.d1) || 0,
      signUps7d: Number(r.d7) || 0,
      lastSignUpAt: r.lastSignUp,
      site: sites[0]?.[0] ?? null,
      sites: sites.length,
      refusedFields: json<string[]>(r.refused, []).filter(Boolean),
      watchFields: json<string[]>(r.fields, []).filter((name) => typeof name === "string" && watchFieldName(name)),
    };
  });
  const last = rows[rows.length - 1];
  const value = (r: Raw) => (sort === "people" ? r.people : sort === "week" ? Number(r.d7) || 0 : r.created_at);
  return c.json({ data, nextCursor: results.length > limit && last ? `${value(last)}.${last.id}` : null });
});

adminConsoleRoutes.get("/forms/:id", async (c) => {
  const id = c.req.param("id");
  const db = c.env.DB;
  const now = Date.now();
  type Raw = FormRowRaw & {
    allowed_origins: string;
    redirect_url: string | null;
    reviewed_at: number | null;
    locale: string | null;
    owner_email: string | null;
    uid: string | null;
    uemail: string | null;
    uname: string | null;
    ucreated: number | null;
    suspended: number;
    people: number;
    opener: string | null;
  };
  const [formRows, channelRows, countRows, monthRows, reportRows] = await db.batch([
    db
      .prepare(
        `SELECT f.id, f.name, f.kind, f.status, f.user_id, f.flagged_reason, f.created_at, f.owner_inbox AS inbox, f.allowed_origins, f.redirect_url, f.reviewed_at, f.owner_email, f.subscriber_count AS people,
                json_extract(f.settings, '$.locale') AS locale, json_extract(f.settings, '$.opener') AS opener, lower(coalesce(u.email, f.owner_email)) AS owner,
                u.id AS uid, u.email AS uemail, u.name AS uname, u.created_at AS ucreated,
                EXISTS (SELECT 1 FROM blocklist b WHERE b.type = 'user' AND b.value = u.id) AS suspended
         FROM forms f LEFT JOIN user u ON u.id = f.user_id WHERE f.id = ?1`,
      )
      .bind(id),
    db.prepare(`SELECT id, type, label, enabled, created_at AS createdAt FROM channels WHERE form_id = ?1 ORDER BY created_at`).bind(id),
    db.prepare(`SELECT status, count(*) AS n FROM submissions WHERE form_id = ?1 GROUP BY status`).bind(id),
    db.prepare(`SELECT coalesce(sum(submissions), 0) AS n FROM usage_daily WHERE scope = 'form' AND scope_id = ?1 AND day >= ?2`).bind(id, monthStartKey(now)),
    db
      .prepare(`SELECT id, reason, details, reporter_email AS reporterEmail, created_at AS createdAt, resolved_at AS resolvedAt FROM abuse_reports WHERE form_id = ?1 ORDER BY created_at DESC LIMIT 50`)
      .bind(id),
  ]);
  const form = (formRows!.results as Raw[])[0];
  if (!form) throw notFound("Form");

  const owner = form.owner;
  const isList = form.kind === "list";
  const listStart = Math.floor(now / DAY) * DAY - (LIST_DAYS - 1) * DAY;
  const [addressRows, blockRows, listTotals, listDaily, listSites, listFields, listRefused, accountLists] = await db.batch([
    db
      .prepare(`SELECT email, verified_at AS confirmedAt, token_sent_at AS confirmationSentAt, reminded_at AS remindedAt FROM email_addresses WHERE user_id IS NULL AND email = ?1`)
      .bind(form.user_id ? "" : (form.owner_email ?? "")),
    // The same spellings the submit check matches (routes/submit.ts): the address, its plus-base and its inbox.
    db
      .prepare(`SELECT type FROM blocklist WHERE (type = 'email' AND value IN (?1, ?2, ?3)) OR (type = 'email_domain' AND value = ?4)`)
      .bind(owner ?? "", owner ? plusBase(owner) : "", owner ? inboxKey(owner) : "", owner ? emailDomain(owner) : ""),
    // A list's sign-up activity, through its own index: counts, times and sites only, never who signed up.
    // For a form these match nothing (the id is no list's), so they cost a lookup each and return nothing.
    db
      .prepare(`SELECT coalesce(sum(created_at >= ?2), 0) AS d1, coalesce(sum(created_at >= ?3), 0) AS d7, max(created_at) AS last FROM subscribers WHERE list_id = ?1`)
      .bind(isList ? id : "", now - DAY, now - 7 * DAY),
    db
      .prepare(`SELECT date(created_at / 1000, 'unixepoch') AS day, count(*) AS n FROM subscribers WHERE list_id = ?1 AND created_at >= ?2 GROUP BY day`)
      .bind(isList ? id : "", listStart),
    db
      .prepare(`SELECT ${hostSql("source")} AS site, count(*) AS n FROM subscribers WHERE list_id = ?1 GROUP BY 1 HAVING site IS NOT NULL ORDER BY n DESC, site LIMIT 5`)
      .bind(isList ? id : ""),
    // Which fields its form sends: the names (JSON keys) among its newest sign-ups, never a value.
    db
      .prepare(
        `SELECT j.key AS name, count(*) AS n
         FROM (SELECT fields FROM subscribers WHERE list_id = ?1 ORDER BY position DESC LIMIT ${LIST_FIELD_SAMPLE}) s, json_each(s.fields) j
         GROUP BY j.key ORDER BY n DESC, name LIMIT 30`,
      )
      .bind(isList ? id : ""),
    // Password-like fields its form sent, which are refused: counted as they arrive (pipeline/list-watch.ts).
    db
      .prepare(
        `SELECT substr(scope_id, ?4) AS name, sum(emails) AS n FROM usage_daily
         WHERE scope = ?1 AND scope_id >= ?2 AND scope_id < ?3 AND day >= ?5 GROUP BY 1 ORDER BY n DESC, name LIMIT 20`,
      )
      // ";" is the character after ":", so the range is exactly this list's `<id>:<name>` rows.
      .bind(REFUSED_FIELD_SCOPE, `${isList ? id : "-"}:`, `${isList ? id : "-"};`, id.length + 2, dayKey(now - 30 * DAY)),
    // An account list shares a cap with the account's other lists: the people on all of them, by forms_user_idx.
    db
      .prepare(`SELECT count(*) AS lists, coalesce(sum(subscriber_count), 0) AS people FROM forms WHERE user_id = ?1 AND kind = 'list'`)
      .bind(isList && form.user_id ? form.user_id : ""),
  ]);
  const counts = Object.fromEntries((countRows!.results as { status: string; n: number }[]).map((r) => [r.status, r.n]));
  const blocked = (blockRows!.results as { type: string }[]).map((r) => r.type);
  type Channel = AdminFormDetailDto["channels"][number];
  const data: AdminFormDetailDto = {
    form: {
      ...formRef(form),
      allowedOrigins: JSON.parse(form.allowed_origins || "[]") as string[],
      redirectUrl: form.redirect_url,
      reviewedAt: form.reviewed_at,
      locale: form.locale,
      // A no-account endpoint keeps its owner address when it's claimed; a form made in the dashboard never has one.
      madeVia: form.owner_email ? "address" : "dashboard",
    },
    opener: requestMeta(form.opener),
    user: form.uid ? { id: form.uid, email: form.uemail!, name: form.uname!, createdAt: form.ucreated!, suspended: Boolean(form.suspended) } : null,
    address: (addressRows!.results[0] as AdminFormDetailDto["address"]) ?? null,
    channels: (channelRows!.results as (Omit<Channel, "enabled"> & { enabled: number })[]).map((ch) => ({ ...ch, enabled: Boolean(ch.enabled) })),
    counts: { ok: counts.ok ?? 0, spam: counts.spam ?? 0, held: counts.held ?? 0, pending_challenge: counts.pending_challenge ?? 0, month: Number((monthRows!.results[0] as { n: number }).n) },
    list: isList
      ? listActivity(c.env, form, now, listStart, listTotals!.results, listDaily!.results, listSites!.results, listFields!.results, listRefused!.results, accountLists!.results)
      : null,
    reports: (reportRows!.results as Omit<AdminReportDto, "form">[]).map((r) => ({
      ...r,
      form: { id: form.id, name: form.name, kind: formRef(form).kind, status: form.status, flaggedReason: form.flagged_reason, ownerEmail: owner },
    })),
    blocked: { email: blocked.includes("email"), domain: blocked.includes("email_domain") },
  };
  return c.json({ data });
});

/** Days of sign-ups a list's page charts. */
const LIST_DAYS = 14;
/** How many of a list's newest sign-ups are read for the names of the fields its form sends. */
const LIST_FIELD_SAMPLE = 500;

function listActivity(
  env: Env,
  form: FormRowRaw & { people: number },
  now: number,
  start: number,
  totals: unknown[],
  daily: unknown[],
  sites: unknown[],
  fields: unknown[],
  refused: unknown[],
  accountLists: unknown[],
): AdminListActivity {
  const limits = getLimits(env);
  const account = (accountLists[0] ?? {}) as { lists?: number; people?: number };
  const t = (totals[0] ?? {}) as { d1: number | null; d7: number | null; last: number | null };
  const perDay = new Map((daily as { day: string; n: number }[]).map((r) => [r.day, Number(r.n)]));
  const days: AdminListActivity["daily"] = [];
  for (let at = start; at <= now; at += DAY) days.push({ day: dayKey(at), signUps: perDay.get(dayKey(at)) ?? 0 });
  return {
    people: form.people,
    // The same caps the sign-up route enforces (routes/lists.ts).
    cap: listCap(limits, { userId: form.user_id, status: form.status }),
    last24h: Number(t.d1) || 0,
    last7d: Number(t.d7) || 0,
    lastSignUpAt: t.last ?? null,
    daily: days,
    sites: (sites as { site: string; n: number }[]).map((r) => ({ site: r.site, signUps: Number(r.n) })),
    fields: (fields as { name: string; n: number }[]).map((r) => ({ name: r.name, signUps: Number(r.n), watch: watchFieldName(r.name) })),
    refusedFields: (refused as { name: string; n: number }[]).map((r) => ({ name: r.name, signUps: Number(r.n) })),
    account: form.user_id ? { lists: Number(account.lists) || 0, people: Number(account.people) || 0, cap: limits.subscribersPerUser } : null,
  };
}

/**
 * Deletes a no-account form the way the dashboard deletes its own (channels and submissions go with it,
 * stored files are removed). Forms in an account are refused: suspend the account or disable the form.
 * The endpoint address's confirmation record is kept, so its cooldown still holds if the address comes back.
 */
adminConsoleRoutes.delete("/forms/:id", async (c) => {
  const db = getDb(c.env);
  const form = await db.select().from(forms).where(eq(forms.id, c.req.param("id"))).get();
  if (!form) throw notFound("Form");
  if (form.userId) throw new ApiError(422, "form_claimed", "This form belongs to an account. Disable it, or suspend the account.");
  if (!(await deleteUnclaimedForm(c.env, form.id))) {
    throw new ApiError(409, "form_claimed", "This form was just claimed by an account, so it wasn't deleted. Disable it, or suspend the account.");
  }
  return c.body(null, 204);
});

/**
 * Deletes a no-account form, its submissions and their files, but only if it's still unclaimed when the
 * delete runs: an owner can claim it between the route's check and here. False when nothing was deleted.
 */
export async function deleteUnclaimedForm(env: Env, id: string): Promise<boolean> {
  const db = getDb(env);
  const withFiles = await submissionsWithFiles(db, [id]);
  const deleted = await db.delete(forms).where(and(eq(forms.id, id), isNull(forms.userId))).returning({ id: forms.id });
  if (!deleted.length) return false;
  await deleteSubmissionFiles(env, withFiles);
  return true;
}

// ── Users ──────────────────────────────────────────────────────────────────

adminConsoleRoutes.get("/users", async (c) => {
  // The id as typed (ids are mixed case); emails and names are matched lowercased.
  const raw = (c.req.query("q") ?? "").trim().slice(0, 200);
  const q = raw.toLowerCase();
  const cursor = c.req.query("cursor");
  const limit = pageSize(c.req.query("limit"));
  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    const like = `%${likeEscape(q)}%`;
    where.push("(u.id = ? OR lower(u.email) LIKE ? ESCAPE '!' OR lower(u.name) LIKE ? ESCAPE '!')");
    params.push(raw, like, like);
  }
  if (cursor) {
    const [at, id] = cursor.split(".");
    where.push("(u.created_at < ? OR (u.created_at = ? AND u.id < ?))");
    params.push(Number(at) || 0, Number(at) || 0, id ?? "");
  }
  type Raw = Omit<AdminUserListItem, "suspended"> & { suspended: number };
  const { results } = await c.env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.created_at AS createdAt,
            (SELECT count(*) FROM forms f WHERE f.user_id = u.id AND f.kind = 'form') AS forms,
            (SELECT count(*) FROM forms f WHERE f.user_id = u.id AND f.kind = 'list') AS lists,
            (SELECT coalesce(sum(f.subscriber_count), 0) FROM forms f WHERE f.user_id = u.id AND f.kind = 'list') AS people,
            (SELECT max(updated_at) FROM session s WHERE s.user_id = u.id) AS lastSeenAt,
            EXISTS (SELECT 1 FROM blocklist b WHERE b.type = 'user' AND b.value = u.id) AS suspended,
            us.heard_from AS heardFrom
     FROM user u LEFT JOIN user_settings us ON us.user_id = u.id
     WHERE ${where.length ? where.join(" AND ") : "1"} ORDER BY u.created_at DESC, u.id DESC LIMIT ?`,
  )
    .bind(...params, limit + 1)
    .all<Raw>();
  const rows = results.slice(0, limit);
  const data: AdminUserListItem[] = rows.map((r) => ({ ...r, suspended: Boolean(r.suspended) }));
  const last = rows[rows.length - 1];
  return c.json({ data, nextCursor: results.length > limit && last ? `${last.createdAt}.${last.id}` : null });
});

adminConsoleRoutes.get("/users/:id", async (c) => {
  const id = c.req.param("id");
  const db = c.env.DB;
  const now = Date.now();
  const [userRows, settingRows, providerRows, suspensionRows, sessionRows, addressRows, formRows, weekRows] = await db.batch([
    db.prepare(`SELECT id, name, email, email_verified AS emailVerified, created_at AS createdAt FROM user WHERE id = ?1`).bind(id),
    db.prepare(`SELECT heard_from AS heardFrom, heard_from_detail AS heardFromDetail, locale FROM user_settings WHERE user_id = ?1`).bind(id),
    db.prepare(`SELECT DISTINCT provider_id AS provider FROM account WHERE user_id = ?1`).bind(id),
    db.prepare(`SELECT reason, created_at AS createdAt FROM blocklist WHERE type = 'user' AND value = ?1`).bind(id),
    db
      .prepare(`SELECT created_at AS createdAt, updated_at AS updatedAt, expires_at AS expiresAt, user_agent AS userAgent FROM session WHERE user_id = ?1 ORDER BY updated_at DESC LIMIT 5`)
      .bind(id),
    db.prepare(`SELECT email, verified_at AS verifiedAt FROM email_addresses WHERE user_id = ?1 ORDER BY created_at`).bind(id),
    db
      .prepare(
        `SELECT f.id, f.name, f.kind, f.status, f.user_id, f.flagged_reason, f.created_at, u.email AS owner, NULL AS inbox,
                f.subscriber_count AS people, ${LAST_SIGN_UP} AS lastSignUp,
                (SELECT coalesce(sum(submissions), 0) FROM usage_daily WHERE scope = 'form' AND scope_id = f.id AND day >= ?2) AS month,
                (SELECT coalesce(sum(submissions), 0) FROM usage_daily WHERE scope = 'form' AND scope_id = f.id AND day >= ?3) AS last30,
                (SELECT s.created_at FROM submissions s WHERE s.form_id = f.id ORDER BY s.id DESC LIMIT 1) AS last,
                (SELECT count(*) FROM channels ch WHERE ch.form_id = f.id) AS channels
         FROM forms f JOIN user u ON u.id = f.user_id WHERE f.user_id = ?1 ORDER BY f.created_at DESC LIMIT 200`,
      )
      .bind(id, monthStartKey(now), dayKey(now - 30 * DAY)),
    // Sign-ups to their lists this week: the last 7 days of sign-ups (a primary-key range), kept to their lists.
    db
      .prepare(`SELECT list_id AS id, count(*) AS n FROM subscribers WHERE id >= ?2 AND list_id IN (SELECT id FROM forms WHERE user_id = ?1 AND kind = 'list') GROUP BY list_id`)
      .bind(id, ulidFloor(now - 7 * DAY)),
  ]);
  const user = (userRows!.results as (Omit<AdminUserDetailDto["user"], "emailVerified"> & { emailVerified: number })[])[0];
  if (!user) throw notFound("User");
  const settings = (settingRows!.results[0] ?? {}) as { heardFrom?: string; heardFromDetail?: string; locale?: string };
  type Raw = FormRowRaw & { month: number; last30: number; last: number | null; channels: number; people: number; lastSignUp: number | null };
  const limits = getLimits(c.env);
  const week = new Map((weekRows!.results as { id: string; n: number }[]).map((r) => [r.id, Number(r.n)]));
  const rows = formRows!.results as Raw[];
  const data: AdminUserDetailDto = {
    user: { ...user, emailVerified: Boolean(user.emailVerified) },
    heardFrom: settings.heardFrom ?? null,
    heardFromDetail: settings.heardFromDetail ?? null,
    locale: settings.locale ?? null,
    providers: (providerRows!.results as { provider: string }[]).map((r) => r.provider),
    suspension: (suspensionRows!.results[0] as AdminUserDetailDto["suspension"]) ?? null,
    sessions: sessionRows!.results as AdminUserDetailDto["sessions"],
    addresses: (addressRows!.results as AdminUserDetailDto["addresses"]) ?? [],
    forms: rows.map((r) => ({
      ...formRef(r),
      submissionsMonth: r.month,
      submissions30d: r.last30,
      lastSubmissionAt: r.last,
      channels: r.channels,
      ...listFigures(r),
      cap: r.kind === "list" ? listCap(limits, { userId: r.user_id, status: r.status }) : null,
      signUps7d: r.kind === "list" ? (week.get(r.id) ?? 0) : null,
    })),
    lists: { people: rows.reduce((total, r) => total + (r.kind === "list" ? r.people : 0), 0), cap: limits.subscribersPerUser },
  };
  return c.json({ data });
});
