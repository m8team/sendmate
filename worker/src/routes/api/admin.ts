import { bigMailProvider, sharedHostingSuffix, HOST_GROUPS, PULSE_RANGES, type AdminGrowthDto, type AdminPulseDto, type PulseRange, type PulseTotals, type AdminHostsDto, type AdminReportDto, type AdminUsageDto, type BlocklistEntryDto, type ErrorGroupDto } from "@sendm8/shared";
import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { z } from "zod";
import { createRouter, requireAdmin } from "../../app";
import { adminConsoleRoutes } from "./admin-console";
import { getDb } from "../../db/client";
import { abuseReports, blocklist, errorGroups, forms, session, submissions, user } from "../../db/schema";
import { ApiError, notFound, readJson } from "../../lib/api-error";
import { hashIp } from "../../lib/crypto";
import { isLocalHost, parseHttpUrl } from "../../lib/http";
import { ulidFloor } from "../../lib/ids";
import { inboxKey, plusBase } from "../../lib/email-address";
import { normaliseSite } from "../../lib/site-block";
import { hostSql } from "../../admin/activity";
import { dayKey } from "../../lib/time";
import { computeUsage } from "../../lib/usage";
import { MCP_BOT_SCOPE, MCP_SCOPE } from "../../mcp/usage";
import { toErrorGroupDto } from "../../ops/errors";

export const adminRoutes = createRouter();

adminRoutes.use("*", requireAdmin);
// The console's pages: what's happening now, activity, form and user lookups, the switch and bulk action.
adminRoutes.route("/", adminConsoleRoutes);

// ── Growth ─────────────────────────────────────────────────────────────────

const DAY = 86_400_000;

/**
 * Sign-ups, and whether their forms get real traffic. A form is "live" when it receives a submission
 * from a public website (not a local dev server, not sendm8 itself) from someone other than its owner.
 */
adminRoutes.get("/growth", async (c) => {
  const now = Date.now();
  const week = now - 7 * DAY;
  const month = now - 30 * DAY;
  const appHost = new URL(c.env.APP_URL).hostname;

  const [counts, sources, recent, named, via, mcp] = (await c.env.DB.batch([
    c.env.DB.prepare(
      `SELECT (SELECT count(*) FROM user) AS users, (SELECT count(*) FROM user WHERE created_at >= ?1) AS usersLast7d,
              (SELECT count(*) FROM forms WHERE kind = 'form') AS forms, (SELECT count(*) FROM forms WHERE kind = 'form' AND created_at >= ?1) AS formsLast7d,
              (SELECT count(*) FROM forms WHERE kind = 'list') AS lists, (SELECT count(*) FROM forms WHERE kind = 'list' AND created_at >= ?1) AS listsLast7d`,
    ).bind(week),
    c.env.DB.prepare(`SELECT heard_from AS source, count(*) AS count FROM user_settings WHERE heard_from IS NOT NULL GROUP BY heard_from ORDER BY count DESC`),
    c.env.DB.prepare(
      `SELECT s.form_id AS formId, s.created_at AS createdAt, json_extract(s.meta, '$.referrer') AS referrer,
              lower(coalesce(json_extract(s.data, '$.email'), json_extract(s.meta, '$.special._replyto'))) AS email,
              lower(coalesce(u.email, f.owner_email)) AS owner
       FROM submissions s JOIN forms f ON f.id = s.form_id LEFT JOIN user u ON u.id = f.user_id
       WHERE s.status = 'ok' AND s.created_at >= ?1
       ORDER BY s.created_at DESC LIMIT 5000`,
    ).bind(month),
    c.env.DB.prepare(
      `SELECT lower(trim(heard_from_detail)) AS name, count(*) AS count FROM user_settings
       WHERE heard_from IN ('ai_assistant', 'ai_builder') AND trim(coalesce(heard_from_detail, '')) != ''
       GROUP BY 1 ORDER BY count DESC LIMIT 20`,
    ),
    // ULIDs sort by time, so an id range reads the primary key instead of scanning every submission.
    c.env.DB.prepare(
      `SELECT json_extract(meta, '$.special._via') AS via, count(DISTINCT form_id) AS forms, count(*) AS submissions
       FROM submissions WHERE id >= ?1 AND status IN ('ok', 'held') AND json_extract(meta, '$.special._via') IS NOT NULL
       GROUP BY 1 ORDER BY forms DESC, submissions DESC LIMIT 30`,
    ).bind(ulidFloor(now - 90 * DAY)),
    c.env.DB.prepare(
      `SELECT scope, scope_id AS key, sum(submissions) AS calls FROM usage_daily
       WHERE scope IN (?1, ?2) AND day >= ?3 GROUP BY scope, scope_id ORDER BY calls DESC`,
    ).bind(MCP_SCOPE, MCP_BOT_SCOPE, dayKey(month)),
  ])) as [D1Result, D1Result, D1Result, D1Result, D1Result, D1Result];

  type Row = { formId: string; createdAt: number; referrer: string | null; email: string | null; owner: string | null };
  const live = (recent.results as Row[]).flatMap((row) => {
    const host = parseHttpUrl(row.referrer)?.hostname.toLowerCase();
    if (!host || isLocalHost(host) || host === appHost || (row.email && row.email === row.owner)) return [];
    return [{ ...row, host }];
  });

  const sites = new Map<string, { forms: Set<string>; submissions: number }>();
  for (const row of live) {
    const site = sites.get(row.host) ?? { forms: new Set(), submissions: 0 };
    site.forms.add(row.formId);
    site.submissions++;
    sites.set(row.host, site);
  }

  const total = counts.results[0] as { users: number; usersLast7d: number; forms: number; formsLast7d: number; lists: number; listsLast7d: number };
  const data: AdminGrowthDto = {
    ...total,
    liveForms30d: new Set(live.map((r) => r.formId)).size,
    liveForms7d: new Set(live.filter((r) => r.createdAt >= week).map((r) => r.formId)).size,
    sources: sources.results as AdminGrowthDto["sources"],
    topSites: [...sites]
      .map(([host, s]) => ({ host, forms: s.forms.size, submissions: s.submissions }))
      .sort((a, b) => b.submissions - a.submissions)
      .slice(0, 10),
    aiNamed: named.results as AdminGrowthDto["aiNamed"],
    via: via.results as AdminGrowthDto["via"],
    mcp: mcpSummary(mcp.results as { scope: string; key: string; calls: number }[]),
  };
  return c.json({ data });
});

/** Totals for real clients and for bots, and the busiest real client/event pairs. */
function mcpSummary(rows: { scope: string; key: string; calls: number }[]): AdminGrowthDto["mcp"] {
  const real = rows.filter((r) => r.scope === MCP_SCOPE);
  const sum = (list: typeof rows) => list.reduce((total, r) => total + r.calls, 0);
  return {
    calls: sum(real),
    botCalls: sum(rows.filter((r) => r.scope === MCP_BOT_SCOPE)),
    clients: real.slice(0, 15).map((r) => {
      const at = r.key.lastIndexOf("|");
      return { event: r.key.slice(0, at), client: r.key.slice(at + 1), calls: r.calls };
    }),
  };
}

// ── Pulse ──────────────────────────────────────────────────────────────────

/** A public site's hostname, or null for no referrer, local dev servers and sendm8 itself. */
function publicHost(referrer: string | null, appHost: string): string | null {
  const host = parseHttpUrl(referrer)?.hostname.toLowerCase();
  return host && !isLocalHost(host) && host !== appHost ? host : null;
}

/**
 * The overview at the top of the admin page. The period is the last `days` UTC calendar days, today
 * included, so the totals match the daily chart; the previous period is the `days` before that.
 */
adminRoutes.get("/pulse", async (c) => {
  const asked = Number(c.req.query("days"));
  const days: PulseRange = (PULSE_RANGES as readonly number[]).includes(asked) ? (asked as PulseRange) : 30;
  const now = Date.now();
  const today = Math.floor(now / DAY) * DAY;
  const start = today - (days - 1) * DAY;
  const prevStart = start - days * DAY;
  const weeksStart = today - 7 * 12 * DAY;
  const appHost = new URL(c.env.APP_URL).hostname;
  const db = c.env.DB;
  const dayOf = (column: string) => `date(${column} / 1000, 'unixepoch')`;

  const results = (await db.batch([
    db.prepare(
      `SELECT ${dayOf("created_at")} AS day, sum(status = 'ok') AS delivered, sum(status = 'spam') AS spam
       FROM submissions WHERE id >= ?1 GROUP BY day`,
    ).bind(ulidFloor(prevStart)),
    db.prepare(
      // Forms and lists apart: a list never gets a submission, so counted as a form it would look like a dud.
      `SELECT ${dayOf("created_at")} AS day, sum(kind = 'form') AS forms, sum(kind = 'form' AND owner_email IS NOT NULL) AS formsNoAccount, sum(kind = 'list') AS lists
       FROM forms WHERE created_at >= ?1 GROUP BY day`,
    ).bind(prevStart),
    db.prepare(`SELECT ${dayOf("created_at")} AS day, count(*) AS accounts FROM user WHERE created_at >= ?1 GROUP BY day`).bind(prevStart),
    db.prepare(
      // Every system email, instant notifications included, is counted once here; user_email is a per-user
      // cap on the same sends, so adding it would count each notification twice.
      `SELECT day, sum(emails) AS emails FROM usage_daily
       WHERE scope = 'system_email' AND scope_id = 'all' AND day >= ?1 GROUP BY day`,
    ).bind(dayKey(prevStart)),
    db.prepare(`SELECT ${dayOf("created_at")} AS day, count(*) AS bounces FROM email_suppressions WHERE created_at >= ?1 GROUP BY day`).bind(prevStart),
    // Sign-up ids are ULIDs too, so the period is a range on the primary key.
    db.prepare(`SELECT ${dayOf("created_at")} AS day, count(*) AS signUps FROM subscribers WHERE id >= ?1 GROUP BY day`).bind(ulidFloor(prevStart)),
    // Delivered submissions with what's needed to tell a live form: the site and whether the owner sent it.
    db.prepare(
      `SELECT s.form_id AS formId, s.created_at AS createdAt, json_extract(s.meta, '$.referrer') AS referrer,
              lower(coalesce(json_extract(s.data, '$.email'), json_extract(s.meta, '$.special._replyto'))) AS email,
              lower(coalesce(u.email, f.owner_email)) AS owner
       FROM submissions s JOIN forms f ON f.id = s.form_id LEFT JOIN user u ON u.id = f.user_id
       WHERE s.id >= ?1 AND s.status = 'ok' LIMIT 50000`,
    ).bind(ulidFloor(prevStart)),
    db.prepare(
      `SELECT date(created_at / 1000, 'unixepoch', '-6 days', 'weekday 1') AS week, count(DISTINCT form_id) AS forms
       FROM submissions WHERE id >= ?1 AND status = 'ok' GROUP BY week ORDER BY week`,
    ).bind(ulidFloor(weeksStart)),
    db.prepare(
      `SELECT id, status, user_id IS NOT NULL AS account,
              EXISTS (SELECT 1 FROM submissions s WHERE s.form_id = forms.id AND s.status = 'ok') AS submitted
       FROM forms WHERE created_at >= ?1 AND kind = 'form'`,
    ).bind(start),
    db.prepare(
      `SELECT coalesce(json_extract(meta, '$.country'), '??') AS country, count(*) AS submissions
       FROM submissions WHERE id >= ?1 AND status = 'ok' GROUP BY 1 ORDER BY submissions DESC LIMIT 10`,
    ).bind(ulidFloor(start)),
    db.prepare(
      `SELECT coalesce(us.locale, json_extract(f.settings, '$.locale'), 'unknown') AS locale, count(*) AS forms
       FROM forms f LEFT JOIN user_settings us ON us.user_id = f.user_id
       WHERE f.created_at >= ?1 GROUP BY 1 ORDER BY forms DESC`,
    ).bind(start),
    db.prepare(
      `SELECT u.id, u.name, u.email, u.created_at AS createdAt,
              (SELECT count(*) FROM forms f WHERE f.user_id = u.id AND f.kind = 'form') AS forms,
              (SELECT count(*) FROM forms f WHERE f.user_id = u.id AND f.kind = 'list') AS lists,
              (SELECT count(*) FROM channels ch JOIN forms f ON f.id = ch.form_id WHERE f.user_id = u.id) AS channels,
              us.heard_from AS heardFrom, us.heard_from_detail AS heardFromDetail, us.locale
       FROM user u LEFT JOIN user_settings us ON us.user_id = u.id ORDER BY u.created_at DESC LIMIT 12`,
    ),
    db.prepare(
      `SELECT f.id, f.kind, coalesce(u.email, f.owner_email) AS owner, f.user_id IS NOT NULL AS account, f.status, f.created_at AS createdAt,
              CASE WHEN f.kind = 'list' THEN f.subscriber_count END AS people,
              (SELECT count(*) FROM submissions s WHERE s.form_id = f.id AND s.status = 'ok') AS submissions,
              (SELECT json_extract(s.meta, '$.referrer') FROM submissions s WHERE s.form_id = f.id AND s.status = 'ok'
                 AND json_extract(s.meta, '$.referrer') IS NOT NULL AND json_extract(s.meta, '$.referrer') NOT LIKE '%localhost%'
                 AND json_extract(s.meta, '$.referrer') NOT LIKE '%127.0.0.1%' ORDER BY s.id LIMIT 1) AS referrer,
              (SELECT json_extract(s.meta, '$.country') FROM submissions s WHERE s.form_id = f.id ORDER BY s.id LIMIT 1) AS country,
              (SELECT json_extract(s.meta, '$.special._via') FROM submissions s WHERE s.form_id = f.id
                 AND json_extract(s.meta, '$.special._via') IS NOT NULL LIMIT 1) AS via
       FROM forms f LEFT JOIN user u ON u.id = f.user_id ORDER BY f.created_at DESC LIMIT 12`,
    ),
    db.prepare(
      `SELECT (SELECT count(*) FROM user) AS accounts, (SELECT count(*) FROM forms WHERE kind = 'form') AS forms, (SELECT count(*) FROM submissions WHERE status = 'ok') AS submissions,
              (SELECT count(*) FROM forms WHERE kind = 'list') AS lists, (SELECT coalesce(sum(subscriber_count), 0) FROM forms WHERE kind = 'list') AS people`,
    ),
  ])) as D1Result[];
  type Rows = Record<string, unknown>[];
  const [subs, formsByDay, accounts, emails, bounces, signUps, delivered, weekly, created, countries, languages, recentAccounts, recentForms, allTime] = results.map(
    (r) => r.results as Rows,
  ) as [Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows, Rows];

  // Every day of both periods, zero-filled, so the chart has no gaps and the totals add up.
  type Day = AdminPulseDto["daily"][number];
  const byDay = new Map<string, Day>();
  for (let t = prevStart; t <= today; t += DAY) {
    const day = dayKey(t);
    byDay.set(day, { day, delivered: 0, spam: 0, forms: 0, formsNoAccount: 0, lists: 0, signUps: 0, accounts: 0, emails: 0, bounces: 0 });
  }
  for (const rows of [subs, formsByDay, accounts, emails, bounces, signUps]) {
    for (const { day, ...counts } of rows) {
      const target = byDay.get(String(day));
      if (target) Object.assign(target, Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v) || 0])));
    }
  }
  const allDays = [...byDay.values()];
  const startKey = dayKey(start);

  // Live: delivered from a public site by someone other than the owner.
  type Sub = { formId: string; createdAt: number; referrer: string | null; email: string | null; owner: string | null };
  const live = (delivered as Sub[]).filter((r) => publicHost(r.referrer, appHost) && !(r.email && r.email === r.owner));
  const formsIn = (rows: Sub[], from: number, to: number) => new Set(rows.filter((r) => r.createdAt >= from && r.createdAt < to).map((r) => r.formId)).size;

  const totals = (rows: Day[], from: number, to: number): PulseTotals => {
    const sum = (key: keyof Omit<Day, "day">) => rows.reduce((total, d) => total + d[key], 0);
    return {
      delivered: sum("delivered"),
      spam: sum("spam"),
      forms: sum("forms"),
      formsNoAccount: sum("formsNoAccount"),
      lists: sum("lists"),
      signUps: sum("signUps"),
      accounts: sum("accounts"),
      activeForms: formsIn(delivered as Sub[], from, to),
      liveForms: formsIn(live, from, to),
      emails: sum("emails"),
      bounces: sum("bounces"),
    };
  };

  const liveSet = new Set(live.map((r) => r.formId));
  type Created = { id: string; status: string; account: number; submitted: number };
  const createdRows = created as Created[];

  type RecentForm = Omit<AdminPulseDto["recentForms"][number], "site" | "account"> & { referrer: string | null; account: number };
  const data: AdminPulseDto = {
    days,
    allTime: allTime[0] as AdminPulseDto["allTime"],
    current: totals(
      allDays.filter((d) => d.day >= startKey),
      start,
      Infinity,
    ),
    previous: totals(
      allDays.filter((d) => d.day < startKey),
      prevStart,
      start,
    ),
    daily: allDays.filter((d) => d.day >= startKey),
    weeklyActive: weekly.map((w) => ({ week: String(w.week), forms: Number(w.forms) })),
    funnel: {
      created: createdRows.length,
      confirmed: createdRows.filter((f) => f.status !== "pending_confirmation").length,
      submitted: createdRows.filter((f) => f.submitted).length,
      live: createdRows.filter((f) => liveSet.has(f.id)).length,
      claimed: createdRows.filter((f) => f.account).length,
    },
    countries: countries as AdminPulseDto["countries"],
    languages: languages as AdminPulseDto["languages"],
    recentAccounts: recentAccounts as AdminPulseDto["recentAccounts"],
    recentForms: (recentForms as RecentForm[]).map(({ referrer, account, people, ...form }) => ({
      ...form,
      people: form.kind === "list" ? Number(people) || 0 : null,
      account: Boolean(account),
      site: publicHost(referrer, appHost),
    })),
  };
  return c.json({ data });
});

// ── Hosts ──────────────────────────────────────────────────────────────────

/** Hostname suffixes per group. Each matches the domain itself and any subdomain of it. */
const HOST_SUFFIXES: [group: string, suffixes: string[]][] = [
  ["Lovable", ["lovable.app", "lovableproject.com", "lovable.dev"]],
  ["Bolt", ["bolt.host", "bolt.new", "webcontainer.io", "stackblitz.io"]],
  ["v0/Vercel", ["vercel.app", "v0.app", "v0.dev"]],
  ["WorkBuddy", ["workbuddy.host", "workbuddy.link"]],
  ["deed.page", ["deed.page"]],
  ["Netlify", ["netlify.app"]],
  ["Cloudflare Pages", ["pages.dev", "workers.dev"]],
  ["GitHub Pages", ["github.io"]],
  ["Firebase", ["web.app", "firebaseapp.com"]],
  ["surge.sh", ["surge.sh"]],
  ["Replit", ["replit.app", "replit.dev", "repl.co"]],
  ["Framer", ["framer.website", "framer.app"]],
  ["Webflow", ["webflow.io"]],
];

const hostCase = HOST_SUFFIXES.map(
  ([group, suffixes]) => `WHEN ${suffixes.map((d) => `host = '${d}' OR host LIKE '%.${d}'`).join(" OR ")} THEN '${group}'`,
).join("\n      ");

/**
 * One statement, aggregated in D1. The hostname is what sits between "://" and the first "/", "?",
 * "#" or ":" (port); turning each of those into "/" and appending one makes it a single cut. `h` is
 * materialized so SQLite works the hostname out once per row: inlined, every reference in the CASE
 * below would repeat the whole expression and the query runs out of memory.
 * Held submissions count; spam and unsolved challenges don't.
 */
const HOSTS_SQL = `
WITH h AS MATERIALIZED (
  SELECT form_id, created_at, ref,
         CASE WHEN instr(ref, '://') > 0 THEN substr(x, 1, instr(x, '/') - 1) END AS host
  FROM (
    SELECT form_id, created_at, ref,
           replace(replace(replace(substr(ref, instr(ref, '://') + 3), '?', '/'), '#', '/'), ':', '/') || '/' AS x
    FROM (SELECT form_id, created_at, lower(trim(json_extract(meta, '$.referrer'))) AS ref FROM submissions WHERE status IN ('ok', 'held'))
  )
), g AS (
  SELECT form_id, created_at, CASE
      WHEN ref LIKE '%://[::1]%' THEN 'Local dev'
      WHEN host IS NULL OR host = '' THEN 'Unknown'
      WHEN host = 'localhost' OR host LIKE '%.localhost' OR host LIKE '127.%' THEN 'Local dev'
      ${hostCase}
      ELSE 'Custom domain' END AS grp
  FROM h
)
SELECT grp, count(*) AS submissions, count(DISTINCT form_id) AS forms,
       coalesce(sum(created_at >= ?1), 0) AS submissions30d, count(DISTINCT CASE WHEN created_at >= ?1 THEN form_id END) AS forms30d
FROM g GROUP BY grp
UNION ALL
SELECT '*', count(*), count(DISTINCT form_id), coalesce(sum(created_at >= ?1), 0), count(DISTINCT CASE WHEN created_at >= ?1 THEN form_id END)
FROM h`;

/** Submissions and forms by where the form is hosted (AI builders, static hosts, custom domains). */
adminRoutes.get("/hosts", async (c) => {
  type Counts = AdminHostsDto["total"];
  const { results } = await c.env.DB.prepare(HOSTS_SQL)
    .bind(Date.now() - 30 * DAY)
    .all<Counts & { grp: string }>();
  const pick = ({ submissions30d, forms30d, submissions, forms }: Counts): Counts => ({ submissions30d, forms30d, submissions, forms });
  const zero: Counts = { submissions30d: 0, forms30d: 0, submissions: 0, forms: 0 };
  const byGroup = new Map(results.map((row) => [row.grp, pick(row)]));
  const data: AdminHostsDto = {
    groups: HOST_GROUPS.map((group) => ({ group, ...(byGroup.get(group) ?? zero) })),
    total: byGroup.get("*") ?? zero,
  };
  return c.json({ data });
});

// ── Errors ─────────────────────────────────────────────────────────────────

adminRoutes.get("/errors", async (c) => {
  const status = c.req.query("status");
  const where = status === "all" ? undefined : status === "resolved" ? isNotNull(errorGroups.resolvedAt) : isNull(errorGroups.resolvedAt);
  const rows = await getDb(c.env).select().from(errorGroups).where(where).orderBy(desc(errorGroups.lastSeenAt)).limit(100).all();
  const data: ErrorGroupDto[] = rows.map(toErrorGroupDto);
  return c.json({ data });
});

for (const [action, resolvedAt] of [
  ["resolve", () => Date.now()],
  ["reopen", () => null],
] as const) {
  adminRoutes.post(`/errors/:id/${action}`, async (c) => {
    const updated = await getDb(c.env)
      .update(errorGroups)
      .set({ resolvedAt: resolvedAt() })
      .where(eq(errorGroups.id, c.req.param("id")))
      .returning({ id: errorGroups.id })
      .get();
    if (!updated) throw notFound("Error");
    return c.json({ ok: true });
  });
}

// ── Reports ────────────────────────────────────────────────────────────────

adminRoutes.get("/reports", async (c) => {
  const openOnly = c.req.query("status") !== "all";
  const rows = await getDb(c.env)
    .select({ report: abuseReports, form: forms, ownerEmail: user.email })
    .from(abuseReports)
    .leftJoin(forms, eq(forms.id, abuseReports.formId))
    .leftJoin(user, eq(user.id, forms.userId))
    .where(openOnly ? isNull(abuseReports.resolvedAt) : undefined)
    .orderBy(desc(abuseReports.createdAt))
    .limit(100)
    .all();

  const data: AdminReportDto[] = rows.map(({ report, form, ownerEmail }) => ({
    id: report.id,
    reason: report.reason,
    details: report.details,
    reporterEmail: report.reporterEmail,
    createdAt: report.createdAt,
    resolvedAt: report.resolvedAt,
    form: form ? { id: form.id, name: form.name, kind: form.kind, status: form.status, flaggedReason: form.flaggedReason, ownerEmail: ownerEmail ?? form.ownerEmail } : null,
  }));
  return c.json({ data });
});

adminRoutes.post("/reports/:id/resolve", async (c) => {
  const updated = await getDb(c.env)
    .update(abuseReports)
    .set({ resolvedAt: Date.now() })
    .where(eq(abuseReports.id, c.req.param("id")))
    .returning({ id: abuseReports.id })
    .get();
  if (!updated) throw notFound("Report");
  return c.json({ data: { ok: true } });
});

// ── Forms ──────────────────────────────────────────────────────────────────

const reasonSchema = z.object({ reason: z.string().trim().min(1).max(200) });

adminRoutes.post("/forms/:id/disable", async (c) => {
  const { reason } = await readJson(c.req.raw, reasonSchema);
  const updated = await getDb(c.env)
    .update(forms)
    .set({ status: "disabled", flaggedReason: reason })
    .where(eq(forms.id, c.req.param("id")))
    .returning({ id: forms.id })
    .get();
  if (!updated) throw notFound("Form");
  return c.json({ data: { ok: true } });
});

/**
 * Clears a flag after review: the form goes back to active, it's marked reviewed (so the
 * sensitive-field hold no longer applies), held submissions are released to the inbox,
 * and open reports are resolved. Released submissions aren't re-notified.
 */
adminRoutes.post("/forms/:id/restore", async (c) => {
  const db = getDb(c.env);
  const formId = c.req.param("id");
  const now = Date.now();
  const form = await db.select().from(forms).where(eq(forms.id, formId)).get();
  if (!form) throw notFound("Form");

  await db.batch([
    db
      .update(forms)
      .set({ status: form.status === "disabled" ? "active" : form.status, flaggedReason: null, reviewedAt: now })
      .where(eq(forms.id, formId)),
    db
      .update(submissions)
      .set({ status: "ok" })
      .where(and(eq(submissions.formId, formId), eq(submissions.status, "held"))),
    db
      .update(abuseReports)
      .set({ resolvedAt: now })
      .where(and(eq(abuseReports.formId, formId), isNull(abuseReports.resolvedAt))),
  ]);
  return c.json({ data: { ok: true } });
});

// ── Users ──────────────────────────────────────────────────────────────────

adminRoutes.post("/users/:id/suspend", async (c) => {
  const { reason } = await readJson(c.req.raw, reasonSchema);
  const db = getDb(c.env);
  const userId = c.req.param("id");
  if (userId === c.get("user").id) throw new ApiError(422, "cannot_suspend_self", "You can't suspend yourself.");
  const target = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).get();
  if (!target) throw notFound("User");

  await db.batch([
    db.insert(blocklist).values({ type: "user", value: userId, reason, createdAt: Date.now() }).onConflictDoUpdate({
      target: [blocklist.type, blocklist.value],
      set: { reason },
    }),
    db
      .update(forms)
      .set({ status: "disabled", flaggedReason: `suspended: ${reason}` })
      .where(eq(forms.userId, userId)),
    db.delete(session).where(eq(session.userId, userId)),
  ]);
  return c.json({ data: { ok: true } });
});

/** Lifts the suspension. Forms stay disabled until restored individually. */
adminRoutes.post("/users/:id/unsuspend", async (c) => {
  await getDb(c.env)
    .delete(blocklist)
    .where(and(eq(blocklist.type, "user"), eq(blocklist.value, c.req.param("id"))));
  return c.json({ data: { ok: true } });
});

// ── Blocklist ──────────────────────────────────────────────────────────────

adminRoutes.get("/blocklist", async (c) => {
  const rows = await getDb(c.env).select().from(blocklist).orderBy(desc(blocklist.createdAt)).limit(500).all();
  const data: BlocklistEntryDto[] = rows.map((r) => ({ type: r.type as BlocklistEntryDto["type"], value: r.value, reason: r.reason, createdAt: r.createdAt }));
  return c.json({ data });
});

const entrySchema = z.object({
  // "ip" takes a raw address and stores only its hash.
  type: z.enum(["ip", "ip_hash", "email", "email_domain", "site"]),
  value: z.string().trim().toLowerCase().min(1).max(254),
  reason: z.string().trim().max(200).optional(),
  /** For a big mail provider's domain or a shared hosting suffix: the value typed out again, to show the admin meant it. */
  confirm: z.string().trim().toLowerCase().max(254).optional(),
});

/** No-account forms and lists on a domain: those a domain block would cut off. A scan of forms, which is small. */
async function formsOnDomain(env: Env, domain: string): Promise<{ forms: number; lists: number }> {
  const row = await env.DB.prepare(
    `SELECT coalesce(sum(kind = 'form'), 0) AS forms, coalesce(sum(kind = 'list'), 0) AS lists FROM forms WHERE user_id IS NULL AND owner_inbox LIKE ?1 ESCAPE '!'`,
  )
    .bind(`%@${domain.replace(/[!%_]/g, (ch) => `!${ch}`)}`)
    .first<{ forms: number; lists: number }>();
  return { forms: row?.forms ?? 0, lists: row?.lists ?? 0 };
}

/**
 * Forms that got a submission from `site` or a subdomain of it in the last 7 days, and lists that got a
 * sign-up from it: those a site block would cut off. The same site rule as the console's site filter, over
 * a week of submissions and a week of sign-ups (a sign-up's page is its stored source).
 */
async function formsFromSite(env: Env, site: string): Promise<{ forms: number; lists: number }> {
  const since = ulidFloor(Date.now() - 7 * DAY);
  const ref = "lower(json_extract(meta, '$.referrer'))";
  const source = "lower(source)";
  const [forms, lists] = await env.DB.batch<{ n: number }>([
    env.DB.prepare(`SELECT count(DISTINCT form_id) AS n FROM submissions WHERE id >= ?1 AND instr(${ref}, ?2) > 0 AND '.' || ${hostSql(ref)} LIKE ?3`).bind(since, site, `%.${site}`),
    env.DB.prepare(`SELECT count(DISTINCT list_id) AS n FROM subscribers WHERE id >= ?1 AND instr(${source}, ?2) > 0 AND '.' || ${hostSql(source)} LIKE ?3`).bind(since, site, `%.${site}`),
  ]);
  return { forms: forms!.results[0]?.n ?? 0, lists: lists!.results[0]?.n ?? 0 };
}

/** ", and 2 lists" after a count of forms, or nothing when there are no lists. */
const andLists = (n: number, what = "") => (n ? ` and ${n} ${what}${n === 1 ? "list" : "lists"}` : "");

/**
 * What a block would cut off, for the Blocks page to show before it asks for confirmation: `domain=` for
 * an email domain (no-account forms and lists on it), `site=` for a website (forms it sent submissions to,
 * and lists it sent sign-ups to, this week). `forms` counts forms only; `lists` counts lists.
 */
adminRoutes.get("/blocklist/impact", async (c) => {
  const rawSite = c.req.query("site");
  if (rawSite !== undefined) {
    const site = normaliseSite(rawSite);
    if (!site) throw new ApiError(422, "invalid_site", "Give a website hostname, like example.com or shop.example.com.");
    return c.json({ data: { site, sharedSuffix: sharedHostingSuffix(site), ...(await formsFromSite(c.env, site)) } });
  }
  const domain = (c.req.query("domain") ?? "").trim().toLowerCase().replace(/^@/, "").replace(/\.+$/, "");
  if (!domain) throw new ApiError(422, "validation_failed", "domain: required");
  return c.json({ data: { domain, bigProvider: bigMailProvider(domain), ...(await formsOnDomain(c.env, domain)) } });
});

/**
 * The value as it's stored: an IP becomes its hash, a domain loses its "@", a site becomes a bare hostname,
 * and an untagged Gmail address becomes its inbox (`kim.lee@googlemail.com` → `kimlee@gmail.com`), which
 * submit checks every spelling against. A tagged address is kept as typed: it blocks only itself.
 */
async function blockValue(env: Env, type: z.infer<typeof entrySchema>["type"], raw: string): Promise<string> {
  if (type === "ip") return (await hashIp(env.IP_HASH_SECRET, raw))!;
  if (type === "email" && plusBase(raw) === raw && inboxKey(raw).endsWith("@gmail.com")) return inboxKey(raw);
  if (type !== "site") return raw.replace(/^@/, "");
  const site = normaliseSite(raw);
  if (!site) throw new ApiError(422, "invalid_site", "Give a website hostname, like example.com or shop.example.com.");
  if (site === new URL(env.APP_URL).hostname.toLowerCase()) throw new ApiError(422, "invalid_site", "That's sendm8's own address.");
  return site;
}

adminRoutes.post("/blocklist", async (c) => {
  const input = await readJson(c.req.raw, entrySchema);
  const type = input.type === "ip" ? "ip_hash" : input.type;
  const value = await blockValue(c.env, input.type, input.value);
  // A big provider's domain would refuse a large share of honest traffic, so it has to be typed out twice.
  if (type === "email_domain" && bigMailProvider(value) && input.confirm?.replace(/^@/, "") !== value) {
    const { forms: n, lists } = await formsOnDomain(c.env, value);
    throw new ApiError(
      422,
      "confirm_required",
      `${value} is a big mail provider. Blocking it cuts off ${n} no-account ${n === 1 ? "form" : "forms"}${andLists(lists, "no-account ")} on it and refuses every visitor who gives a ${value} address. Send the domain again as "confirm" to block it anyway.`,
    );
  }
  // A shared hosting suffix covers every unrelated site under it, so it's typed out twice too.
  if (type === "site" && sharedHostingSuffix(value) && input.confirm !== value) {
    const { forms: n, lists } = await formsFromSite(c.env, value);
    throw new ApiError(
      422,
      "confirm_required",
      lists
        ? `${value} is shared by many unrelated sites. Blocking it refuses submissions and sign-ups from every site on it: ${n} ${n === 1 ? "form" : "forms"} got a submission and ${lists} ${lists === 1 ? "list" : "lists"} got a sign-up from there in the last 7 days. Send ${value} again as "confirm" to block it anyway.`
        : `${value} is shared by many unrelated sites. Blocking it refuses submissions from every site on it: ${n} ${n === 1 ? "form" : "forms"} got one from there in the last 7 days. Send ${value} again as "confirm" to block it anyway.`,
    );
  }
  await getDb(c.env)
    .insert(blocklist)
    .values({ type, value, reason: input.reason ?? null, createdAt: Date.now() })
    .onConflictDoUpdate({ target: [blocklist.type, blocklist.value], set: { reason: input.reason ?? null } });
  return c.json({ data: { type, value } }, 201);
});

adminRoutes.delete("/blocklist", async (c) => {
  const input = await readJson(c.req.raw, z.object({ type: z.enum(["ip_hash", "email", "email_domain", "user", "site"]), value: z.string().min(1).max(254) }));
  await getDb(c.env)
    .delete(blocklist)
    .where(and(eq(blocklist.type, input.type), eq(blocklist.value, input.value)));
  return c.body(null, 204);
});

// ── Usage (free-tier headroom) ────────────────────────────────────────────

adminRoutes.get("/usage", async (c) => {
  const data: AdminUsageDto = await computeUsage(c.env);
  return c.json({ data });
});
