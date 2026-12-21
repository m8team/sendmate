import type {
  AdminFormDetailDto,
  AdminFormListItem,
  AdminGrowthDto,
  AdminHostsDto,
  AdminListListItem,
  AdminListPulseDto,
  AdminSignUpItem,
  AdminUsageDto,
  AdminNewFormItem,
  AdminNowDto,
  AdminOffendersDto,
  AdminPulseDto,
  AdminReportDto,
  AdminSubmissionContents,
  AdminSubmissionItem,
  AdminUserDetailDto,
  AdminUserListItem,
  BulkDisablePreviewDto,
  BulkDisableResultDto,
  NewEndpointsPause,
  SubmissionMeta,
} from "@sendm8/shared";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { formsQuery, hostSql, parseFilters, signUpsQuery, siteOf, submissionsQuery } from "../src/admin/activity";
import { deleteUnclaimedForm } from "../src/routes/api/admin-console";
import { inboxKey } from "../src/lib/email-address";
import { abuseReports, emailAddresses, forms, submissions, subscribers, usageDaily } from "../src/db/schema";
import { newFormId, newId } from "../src/lib/ids";
import { getLimits } from "../src/config";
import { claimSystemEmail } from "../src/email/budget";
import { dayKey, hourKey } from "../src/lib/time";
import { REFUSED_FIELD_SCOPE } from "../src/pipeline/list-watch";
import { addChannel, api, createForm, createUser, db, DISCORD_URL, mockFetch, postJson, signIn, waitFor } from "./helpers";
import { ulid } from "ulidx";

type Page<T> = { data: T[]; nextCursor: string | null };
type Data<T> = { data: T };
type Err = { error: { code: string; message: string } };

let headers: Record<string, string>;
beforeAll(async () => {
  headers = (await signIn((await createUser({ email: "boss@sendm8.test" })).id)).headers;
});
const get = <T>(path: string) => api<T>(path, { headers });

const MIN = 60_000;
const HOUR = 60 * MIN;
const ip = (n: number) => `${n.toString(16).padStart(8, "0")}${"c".repeat(24)}`;

interface Seed {
  owner?: string;
  userId?: string | null;
  status?: "active" | "pending_confirmation" | "disabled" | "paused";
  ago?: number;
  country?: string | null;
  ipHash?: string | null;
  referrer?: string | null;
  subStatus?: "ok" | "spam" | "held";
  submissions?: number;
  data?: Record<string, string | string[]>;
  meta?: Partial<SubmissionMeta>;
}

/** A form with its first submissions, as if made `ago` ms ago, with the request details given. */
async function seed(s: Seed) {
  const createdAt = Date.now() - (s.ago ?? MIN);
  const id = newFormId();
  await db()
    .insert(forms)
    .values({ id, userId: s.userId ?? null, name: `Form for ${s.owner ?? "x"}`, ownerEmail: s.userId ? null : (s.owner ?? null), ownerInbox: s.userId || !s.owner ? null : inboxKey(s.owner), status: s.status ?? "pending_confirmation", createdAt });
  for (let i = 0; i < (s.submissions ?? 1); i++) {
    await db()
      .insert(submissions)
      .values({
        id: ulid(createdAt + i).toLowerCase(),
        formId: id,
        data: s.data ?? { email: "visitor@example.org", message: "hi" },
        meta: {
          ipHash: s.ipHash ?? null,
          country: s.country ?? null,
          userAgent: "Mozilla/5.0 Test",
          referrer: s.referrer ?? null,
          special: {},
          spamReasons: s.subStatus === "spam" ? ["link_heavy"] : [],
          ...s.meta,
        },
        status: s.subStatus ?? "ok",
        createdAt: createdAt + i,
      });
  }
  return id;
}

/**
 * A list as if made `ago` ms ago, with `people` sign-ups spread from then to now. Each sign-up has a made-up
 * address and name, and `fields` if given, so tests can check none of it reaches the console.
 */
async function seedList(s: {
  owner?: string;
  userId?: string | null;
  status?: "active" | "pending_confirmation";
  ago?: number;
  people?: number;
  source?: string;
  ipHash?: string;
  fields?: Record<string, string>;
}) {
  const createdAt = Date.now() - (s.ago ?? 10 * MIN);
  const id = newFormId();
  const people = s.people ?? 0;
  await db()
    .insert(forms)
    .values({
      id,
      kind: "list",
      userId: s.userId ?? null,
      name: `List for ${s.owner ?? "x"}`,
      ownerEmail: s.userId ? null : (s.owner ?? null),
      ownerInbox: s.userId || !s.owner ? null : inboxKey(s.owner),
      status: s.status ?? "active",
      subscriberCount: people,
      createdAt,
    });
  for (let i = 0; i < people; i++) {
    // Spread evenly from just after the list was made to just now.
    const at = people === 1 ? createdAt + 1000 : Math.round(createdAt + 1000 + (i * (Date.now() - createdAt - 2000)) / (people - 1));
    await db()
      .insert(subscribers)
      .values({
        id: ulid(at).toLowerCase(),
        listId: id,
        email: `person${i}@signed-up.example`,
        inbox: `person${i}@signed-up.example`,
        name: `Signed Up Person ${i}`,
        fields: s.fields ?? {},
        position: i + 1,
        source: s.source ?? null,
        ipHash: s.ipHash ?? null,
        createdAt: at,
      });
  }
  return id;
}

describe("admin console access", () => {
  it("refuses every route to someone who isn't an admin", async () => {
    const regular = await signIn();
    const routes: [string, string, unknown?][] = [
      ["GET", "/admin/now"],
      ["PUT", "/admin/switches/new-endpoints", { on: true }],
      ["GET", "/admin/activity/submissions"],
      ["GET", "/admin/activity/forms"],
      ["GET", "/admin/activity/offenders"],
      ["GET", "/admin/bulk/preview?country=T1"],
      ["POST", "/admin/bulk/disable", { filters: { country: "T1" }, reason: "x" }],
      ["GET", "/admin/forms"],
      ["GET", "/admin/lists"],
      ["GET", "/admin/activity/signups"],
      ["GET", "/admin/pulse/lists"],
      ["GET", "/admin/forms/abcdefghjk"],
      ["DELETE", "/admin/forms/abcdefghjk"],
      ["GET", "/admin/users"],
      ["GET", "/admin/users/someone"],
      ["GET", "/admin/submissions/01jabcdefghjkmnpqrstvwxyz0/contents?reveal=1"],
      ["GET", "/admin/blocklist"],
      ["GET", "/admin/blocklist/impact?domain=gmail.com"],
      ["GET", "/admin/blocklist/impact?site=github.io"],
      ["POST", "/admin/blocklist", { type: "site", value: "example.com" }],
      ["DELETE", "/admin/blocklist", { type: "site", value: "example.com" }],
    ];
    for (const [method, path, body] of routes) {
      const res = await api(path, { method, body, headers: regular.headers });
      expect(res.status, `${method} ${path}`).toBe(404);
    }
    expect((await api<{ data: NewEndpointsPause | null }>("/admin/now", { headers })).status).toBe(200);
  });
});

describe("SQL helpers", () => {
  it("cuts the same site out of a referrer in SQL as siteOf() does in code", async () => {
    const cases: [string, string | null][] = [
      ["https://shop.example.com/contact?x=1", "shop.example.com"],
      ["http://example.com:8080", "example.com"],
      ["https://example.com#top", "example.com"],
      ["HTTPS://Shop.Example.COM/", "shop.example.com"],
      ["https://evil-dot.example./x", "evil-dot.example"],
      ["https://u:p@evil-user.example/x", "evil-user.example"],
      ["https://a@b@evil-at.example:443/x", "evil-at.example"],
      ["https://evil-bs.example\\x", "evil-bs.example"],
      ["https:\\\\evil-bs2.example/x", "evil-bs2.example"],
      ["https:evil-noslash.example/x", "evil-noslash.example"],
      [" https://padded.example/ ", "padded.example"],
      ["ftp://example.com/", null],
      ["not a url", null],
      ["https:///", null],
    ];
    for (const [url, host] of cases) {
      const row = await env.DB.prepare(`SELECT ${hostSql("u")} AS h FROM (SELECT ?1 AS u)`).bind(url).first<{ h: string | null }>();
      expect(row?.h, url).toBe(host);
      expect(siteOf(url), url).toBe(host);
    }
  });
});

describe("query plans", () => {
  // D1's prepared statement keeps its SQL and values; EXPLAIN QUERY PLAN shows which indexes it would use.
  const plan = async (stmt: D1PreparedStatement) => {
    const { statement, params } = stmt as unknown as { statement: string; params: unknown[] };
    const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${statement}`).bind(...params).all<{ detail: string }>();
    return results.map((r) => r.detail).join("\n");
  };

  it("serves an owner-address filter from the owner_inbox index, not a scan of the window", async () => {
    const subs = await plan(submissionsQuery(env.DB, parseFilters({ owner: "kim@example.com", window: "30d" }), { limit: 50, now: Date.now() }));
    expect(subs).toContain("forms_owner_inbox_idx");
    expect(subs).toContain("submissions_form_idx");
    expect(subs).toContain("forms_user_idx");
    expect(subs).not.toMatch(/SCAN (s|submissions|fu|forms)\b/);
    const newForms = await plan(formsQuery(env.DB, parseFilters({ owner: "kim@example.com", window: "30d" }), { limit: 50, now: Date.now() }));
    expect(newForms).toContain("forms_owner_inbox_idx");
  });

  it("reads the sign-ups feed by a range of its ids, not a scan of every sign-up", async () => {
    const cases: Record<string, string>[] = [{ window: "24h" }, { window: "7d", site: "example.com" }, { window: "7d", ip: "abcdef12" }];
    for (const filters of cases) {
      const feed = await plan(signUpsQuery(env.DB, parseFilters(filters), { limit: 50, now: Date.now() }));
      expect(feed, JSON.stringify(filters)).toMatch(/SEARCH p USING INDEX sqlite_autoindex_subscribers_1 \(id>\?\)/);
      expect(feed, JSON.stringify(filters)).not.toMatch(/SCAN p\b/);
    }
  });
});

describe("now", () => {
  it("counts each instant notification once in the system emails", async () => {
    const emails = async () => (await get<Data<AdminNowDto>>("/admin/now")).body.data.metrics.find((m) => m.key === "emails")!.day;
    const before = await emails();
    const owner = await createUser({ email: "instant@now-emails.dev" });
    expect(await claimSystemEmail(env.DB, getLimits(env), "instant", owner.id, Date.now())).toBe(true);
    expect((await emails()) - before).toBe(1);
  });

  it("counts the last hour and day against the week before, and shows the switch", async () => {
    await seed({ owner: "now-a@now.dev", ago: 10 * MIN });
    await seed({ owner: "now-b@now.dev", ago: 3 * 86_400_000 });
    const before = await get<Data<AdminNowDto>>("/admin/now");
    const forms = before.body.data.metrics.find((m) => m.key === "forms")!;
    expect(forms.hour).toBeGreaterThanOrEqual(1);
    expect(forms.day).toBeGreaterThanOrEqual(forms.hour!);
    expect(forms.dayNormal).toBeGreaterThan(0);
    expect(before.body.data.pause).toBeNull();

    const on = await api<Data<NewEndpointsPause>>("/admin/switches/new-endpoints", { method: "PUT", body: { on: true, reason: "flood" }, headers });
    expect(on.body.data).toMatchObject({ reason: "flood", by: "boss@sendm8.test" });
    expect((await get<Data<AdminNowDto>>("/admin/now")).body.data.pause).toMatchObject({ reason: "flood" });
    await api("/admin/switches/new-endpoints", { method: "PUT", body: { on: false }, headers });
    expect((await get<Data<AdminNowDto>>("/admin/now")).body.data.pause).toBeNull();
  });

});

describe("activity", () => {
  const T1 = ip(1);
  beforeAll(async () => {
    // An attack: plus-aliases of one Gmail inbox from Tor, plus some normal traffic.
    for (let i = 0; i < 6; i++) await seed({ owner: `flood.target+${i}@gmail.com`, ago: (5 + i) * MIN, country: "T1", ipHash: i % 2 ? T1 : ip(100 + i), referrer: "https://attacker.example/x" });
    await seed({ owner: "floodtarget@gmail.com", ago: 20 * MIN, country: "T1", ipHash: T1 });
    await seed({ owner: "real@bakery.dev", ago: 30 * MIN, country: "GB", ipHash: ip(2), referrer: "https://www.bakery.dev/contact", status: "active", submissions: 3 });
    const owner = await createUser({ email: "account@agency.dev" });
    await seed({ userId: owner.id, ago: 40 * MIN, country: "DE", ipHash: ip(3), referrer: "https://agency.dev/", status: "active" });
    await seed({ owner: "old@bakery.dev", ago: 3 * HOUR, country: "GB", ipHash: ip(4), subStatus: "spam" });
  });

  it("lists submissions newest first with full details, a page at a time", async () => {
    const first = await get<Page<AdminSubmissionItem>>("/admin/activity/submissions?window=1h&limit=4");
    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(4);
    const ids = first.body.data.map((s) => s.id);
    expect([...ids].sort().reverse()).toEqual(ids);
    const item = first.body.data[0]!;
    expect(item.form.owner).toContain("@");
    expect(item.meta.userAgent).toBe("Mozilla/5.0 Test");
    expect(item.contents.fields.map((f) => [f.name, f.value])).toEqual([
      ["email", "visitor@example.org"],
      ["message", "hi"],
    ]);
    expect(item.contents.preview).toBe("visitor@example.org · hi");

    const next = await get<Page<AdminSubmissionItem>>(`/admin/activity/submissions?window=1h&limit=4&cursor=${first.body.nextCursor}`);
    expect(next.body.data[0]!.id < ids[3]!).toBe(true);
  });

  it("filters submissions by inbox, domain, IP hash prefix, country, site, account and status", async () => {
    const count = async (q: string) => (await get<Page<AdminSubmissionItem>>(`/admin/activity/submissions?limit=100&${q.includes("window=") ? q : `window=24h&${q}`}`)).body.data.length;
    expect(await count("owner=flood.target%2Bwhatever@googlemail.com")).toBe(7);
    // The same inbox spelled with a trailing dot, as inboxKey() reads it.
    expect(await count("owner=Flood.Target@gmail.com.")).toBe(7);
    expect(await count("owner=bakery.dev")).toBe(4);
    // Filters no index covers reach back 7 days at most; an inbox or form filter can go further.
    const wide = await get<Err>("/admin/activity/submissions?window=30d&country=T1");
    expect([wide.status, wide.body.error.code]).toEqual([422, "window_too_wide"]);
    expect((await get<Page<AdminSubmissionItem>>("/admin/activity/submissions?window=30d&owner=floodtarget@gmail.com")).status).toBe(200);
    expect(await count(`ip=${T1.slice(0, 10)}`)).toBe(4);
    expect(await count("country=t1")).toBe(7);
    expect(await count("site=bakery.dev")).toBe(3);
    expect(await count("site=attacker.example&country=T1")).toBe(6);
    expect(await count("account=yes&country=DE")).toBe(1);
    expect(await count("status=spam&owner=bakery.dev")).toBe(1);
    expect(await count("window=1h&owner=bakery.dev")).toBe(3);
  });

  it("refuses filters it can't read, rather than ignoring them", async () => {
    for (const q of ["country=Germany", "ip=xyz", "site=localhost", "window=2d", "status=nope"]) {
      expect((await get<Err>(`/admin/activity/submissions?${q}`)).status, q).toBe(422);
    }
  });

  it("lists new forms with the request that created them", async () => {
    const page = await get<Page<AdminNewFormItem>>("/admin/activity/forms?window=1h&country=T1&limit=5");
    expect(page.body.data).toHaveLength(5);
    expect(page.body.data.every((f) => f.first?.country === "T1" && f.form.owner?.endsWith("@gmail.com"))).toBe(true);
    const rest = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&country=T1&limit=5&cursor=${page.body.nextCursor}`);
    expect(rest.body.data).toHaveLength(2);
    expect(rest.body.nextCursor).toBeNull();

    const account = await get<Page<AdminNewFormItem>>("/admin/activity/forms?window=1h&account=yes");
    expect(account.body.data.map((f) => f.form.owner)).toContain("account@agency.dev");
    const busy = await get<Page<AdminNewFormItem>>("/admin/activity/forms?window=1h&owner=real@bakery.dev");
    expect(busy.body.data[0]!.submissions).toBe(3);
  });

  it("puts the biggest inbox, IP, country and site at the top of the offenders", async () => {
    const res = await get<Data<AdminOffendersDto>>("/admin/activity/offenders?window=1h");
    const { forms: f, submissions: s } = res.body.data;
    expect(f.inbox[0]).toEqual({ key: "floodtarget@gmail.com", count: 7, unconfirmed: 7 });
    expect(f.domain[0]!.key).toBe("gmail.com");
    expect(f.country[0]).toMatchObject({ key: "T1", count: 7 });
    expect(f.ip[0]).toMatchObject({ key: T1, count: 4 });
    expect(f.site[0]).toMatchObject({ key: "attacker.example", count: 6 });
    expect(s.site.map((g) => g.key)).toContain("www.bakery.dev");
    expect(s.form.find((g) => g.count === 3)?.label).toBe("real@bakery.dev");
  });
});

describe("bulk disable", () => {
  it("previews and disables only unclaimed, unconfirmed forms that match", async () => {
    const pending = await Promise.all([0, 1, 2].map((i) => seed({ owner: `bulk+${i}@victim-inbox.dev`, country: "T1", ipHash: ip(50) })));
    const confirmed = await seed({ owner: "bulk+confirmed@victim-inbox.dev", status: "active", country: "T1", ipHash: ip(50) });
    const user = await createUser({ email: "bulk@victim-inbox.dev" });
    const claimed = await seed({ userId: user.id, status: "pending_confirmation", country: "T1", ipHash: ip(50) });

    const preview = await get<Data<BulkDisablePreviewDto>>("/admin/bulk/preview?window=1h&owner=bulk@victim-inbox.dev");
    expect(preview.body.data).toMatchObject({ matching: 3, skipped: 2, inAccount: 1, confirmed: 1, disabled: 0, capped: false });
    expect(preview.body.data.sample.map((f) => f.id).sort()).toEqual([...pending].sort());

    const res = await api<Data<BulkDisableResultDto>>("/admin/bulk/disable", { method: "POST", body: { filters: { window: "1h", owner: "bulk@victim-inbox.dev" }, reason: "plus-alias flood" }, headers });
    expect(res.body.data).toEqual({ disabled: 3, more: false });
    const status = async (id: string) => (await db().select().from(forms).where(eq(forms.id, id)).get())!;
    for (const id of pending) expect(await status(id)).toMatchObject({ status: "disabled", flaggedReason: "bulk: plus-alias flood" });
    expect((await status(confirmed)).status).toBe("active");
    expect((await status(claimed)).status).toBe("pending_confirmation");

    // Running it again finds nothing left to do.
    const again = await api<Data<BulkDisableResultDto>>("/admin/bulk/disable", { method: "POST", body: { filters: { window: "1h", owner: "bulk@victim-inbox.dev" }, reason: "x" }, headers });
    expect(again.body.data).toEqual({ disabled: 0, more: false });
  });

  it("needs a filter beyond the time window", async () => {
    expect((await get<Err>("/admin/bulk/preview?window=1h")).body.error.code).toBe("filter_required");
    const res = await api<Err>("/admin/bulk/disable", { method: "POST", body: { filters: { window: "1h", status: "active" }, reason: "x" }, headers });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("filter_required");
  });
});

describe("site filters", () => {
  it("match every referrer the site groups count, and bulk disable reaches them", async () => {
    const referrers = { "evil-dot.example": "https://evil-dot.example./x", "evil-user.example": "https://u:p@evil-user.example/x", "evil-bs.example": "https://evil-bs.example\\x" };
    for (const [i, referrer] of Object.values(referrers).entries()) await seed({ owner: `odd-ref+${i}@site-filter.dev`, ago: 2 * MIN, referrer });
    const offenders = (await get<Data<AdminOffendersDto>>("/admin/activity/offenders?window=1h&owner=site-filter.dev")).body.data;
    for (const site of Object.keys(referrers)) {
      expect(offenders.forms.site.find((g) => g.key === site), site).toMatchObject({ count: 1 });
      expect(offenders.submissions.site.find((g) => g.key === site), site).toMatchObject({ count: 1 });
      expect((await get<Page<AdminSubmissionItem>>(`/admin/activity/submissions?window=1h&site=${site}`)).body.data, site).toHaveLength(1);
      expect((await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&site=${site}`)).body.data, site).toHaveLength(1);
      expect((await get<Data<BulkDisablePreviewDto>>(`/admin/bulk/preview?window=1h&site=${site}`)).body.data.matching, site).toBe(1);
    }
  });
});

describe("forms", () => {
  it("finds forms by owner, id, name and site", async () => {
    const id = await seed({ owner: "lookup@findme.dev", referrer: "https://landing.findme-site.dev/" });
    const search = async (q: string) => (await get<Page<AdminFormListItem>>(`/admin/forms?q=${encodeURIComponent(q)}`)).body.data.map((f) => f.id);
    expect(await search("lookup@findme")).toContain(id);
    expect(await search(id)).toEqual([id]);
    expect(await search("Form for lookup")).toContain(id);
    expect(await search("findme-site.dev")).toContain(id);
    const list = await get<Page<AdminFormListItem>>("/admin/forms?limit=2&status=pending_confirmation&account=no");
    expect(list.body.data).toHaveLength(2);
    expect(list.body.nextCursor).toBeTruthy();
  });

  it("shows a form with its owner, channel labels, counts and reports, never channel secrets", async () => {
    const user = await createUser({ email: "detail-owner@agency.dev" });
    const id = await seed({ userId: user.id, status: "active", submissions: 2 });
    await addChannel(id, "discord", { url: DISCORD_URL });
    await db().insert(abuseReports).values({ id: newId(), formId: id, reason: "phishing", createdAt: Date.now() });
    const res = await get<Data<AdminFormDetailDto>>(`/admin/forms/${id}`);
    expect(res.body.data.user).toMatchObject({ id: user.id, email: "detail-owner@agency.dev", suspended: false });
    expect(res.body.data.channels).toEqual([expect.objectContaining({ type: "discord", label: "discord", enabled: true })]);
    expect(res.body.data.counts).toMatchObject({ ok: 2, spam: 0 });
    expect(res.body.data.reports).toHaveLength(1);
    expect(JSON.stringify(res.body)).not.toContain("discord.com/api/webhooks");
    expect((await get(`/admin/forms/zzzzzzzzzz`)).status).toBe(404);
  });

  it("shows a no-account form's confirmation state", async () => {
    const id = await seed({ owner: "pending@confirm-state.dev" });
    await db().insert(emailAddresses).values({ id: newId(), userId: null, email: "pending@confirm-state.dev", tokenSentAt: 1234, createdAt: Date.now() });
    const res = await get<Data<AdminFormDetailDto>>(`/admin/forms/${id}`);
    expect(res.body.data.address).toEqual({ email: "pending@confirm-state.dev", confirmedAt: null, confirmationSentAt: 1234, remindedAt: null });
    expect(res.body.data.user).toBeNull();
  });

  it("deletes a no-account form with its submissions, and refuses account forms", async () => {
    const id = await seed({ owner: "delete-me@gone.dev", submissions: 2 });
    expect((await api(`/admin/forms/${id}`, { method: "DELETE", headers })).status).toBe(204);
    expect(await db().select().from(forms).where(eq(forms.id, id)).get()).toBeUndefined();
    expect(await db().select().from(submissions).where(eq(submissions.formId, id)).all()).toHaveLength(0);

    const accountForm = await createForm();
    const refused = await api<Err>(`/admin/forms/${accountForm.id}`, { method: "DELETE", headers });
    expect(refused.status).toBe(422);
    expect(refused.body.error.code).toBe("form_claimed");
  });

  it("leaves a form alone if it was claimed between the check and the delete", async () => {
    const id = await seed({ owner: "race@claimed.dev" });
    const owner = await createUser({ email: "race@claimed.dev" });
    // As if the owner signed up and claimed it after the route read the form as unclaimed.
    await db().update(forms).set({ userId: owner.id }).where(eq(forms.id, id));
    expect(await deleteUnclaimedForm(env, id)).toBe(false);
    expect(await db().select().from(forms).where(eq(forms.id, id)).get()).toMatchObject({ userId: owner.id });
  });
});

describe("users", () => {
  it("finds users and shows one with their forms, sessions and suspension", async () => {
    const user = await createUser({ email: "someone@users-page.dev", name: "Sam Someone" });
    await signIn(user.id);
    const formId = await seed({ userId: user.id, status: "active" });
    const list = await get<Page<AdminUserListItem>>("/admin/users?q=users-page");
    expect(list.body.data).toEqual([expect.objectContaining({ id: user.id, forms: 1, suspended: false })]);
    // Account ids are mixed case, so an id search is compared as typed.
    const mixed = await createUser({ id: "Xy7QpLmN0aBcDeFgHiJkLmNo", email: "mixed@users-page.dev" });
    expect((await get<Page<AdminUserListItem>>(`/admin/users?q=${encodeURIComponent(` ${mixed.id} `)}`)).body.data.map((u) => u.id)).toEqual([mixed.id]);
    expect(list.body.data[0]!.lastSeenAt).toBeTruthy();

    await api(`/admin/users/${user.id}/suspend`, { method: "POST", body: { reason: "testing" }, headers });
    const detail = await get<Data<AdminUserDetailDto>>(`/admin/users/${user.id}`);
    expect(detail.body.data.user).toMatchObject({ email: "someone@users-page.dev", emailVerified: true });
    expect(detail.body.data.suspension).toMatchObject({ reason: "testing" });
    expect(detail.body.data.forms.map((f) => f.id)).toEqual([formId]);
    expect((await get(`/admin/users/nobody-here`)).status).toBe(404);
  });
});

describe("message contents", () => {
  let formId: string;
  beforeAll(async () => {
    // Flood-shaped: the same text from many addresses, plus a phishing form's held submission.
    formId = await seed({ owner: "contents@inbox.dev", ago: 2 * MIN, country: "NL", data: { email: "a1@x.dev", message: "Test SM8" }, submissions: 3 });
    await seed({
      owner: "phish@inbox.dev",
      ago: 3 * MIN,
      subStatus: "held",
      data: { email: "victim@x.dev", Password: "hunter2", "card number": "4111 1111 1111 1111", note: "<img src=x onerror=alert(1)>", tags: ["a", "b"], long: "z".repeat(5000) },
      meta: { spamReasons: ["sensitive_field:Password"], special: { _subject: "Your account", _replyto: "victim@x.dev" }, files: [{ id: "f1", field: "id", name: "passport.jpg", size: 2048, type: "image/jpeg", key: "k" }] },
    });
  });
  const find = async (owner: string) =>
    (await get<Page<AdminSubmissionItem>>(`/admin/activity/submissions?window=1h&limit=100&owner=${encodeURIComponent(owner)}`)).body.data;

  it("returns what visitors wrote to an admin, as text, cut to a budget, with sensitive values withheld", async () => {
    const [held] = await find("phish@inbox.dev");
    const c = held!.contents;
    const by = Object.fromEntries(c.fields.map((f) => [f.name, f]));
    expect(by.Password).toMatchObject({ value: null, sensitive: true, length: 7 });
    expect(by["card number"]).toMatchObject({ value: null, sensitive: true });
    expect(by.note!.value).toBe("<img src=x onerror=alert(1)>");
    expect(by.tags!.value).toBe("a, b");
    expect(by.long).toMatchObject({ truncated: true, length: 5000 });
    expect(by.long!.value!.length).toBeLessThanOrEqual(400);
    expect(c.special).toEqual([
      expect.objectContaining({ name: "_subject", value: "Your account" }),
      expect.objectContaining({ name: "_replyto", value: "victim@x.dev" }),
    ]);
    expect(c.files).toEqual([{ field: "id", name: "passport.jpg", size: 2048 }]);
    expect(c.preview).not.toMatch(/hunter2|4111/);
    expect(c.preview.length).toBeLessThanOrEqual(160);
    expect(JSON.stringify(held)).not.toMatch(/hunter2|4111|"key"/);
  });

  it("gives one submission in full, and a sensitive value only when asked", async () => {
    const [held] = await find("phish@inbox.dev");
    const full = await get<Data<AdminSubmissionContents>>(`/admin/submissions/${held!.id}/contents`);
    const value = (name: string, c: AdminSubmissionContents) => c.fields.find((f) => f.name === name)?.value;
    expect(value("long", full.body.data)).toHaveLength(5000);
    expect(value("Password", full.body.data)).toBeNull();
    const revealed = await get<Data<AdminSubmissionContents>>(`/admin/submissions/${held!.id}/contents?reveal=1`);
    expect(value("Password", revealed.body.data)).toBe("hunter2");
    expect(revealed.body.data.preview).not.toContain("hunter2");
    expect((await get(`/admin/submissions/nope/contents`)).status).toBe(404);
  });

  it("groups identical messages, leaving out addresses and held submissions", async () => {
    const offenders = await get<Data<AdminOffendersDto>>(`/admin/activity/offenders?window=1h&form=${formId}`);
    expect(offenders.body.data.submissions.message[0]).toEqual({ key: "Test SM8", count: 3 });
    const all = await get<Data<AdminOffendersDto>>("/admin/activity/offenders?window=1h");
    expect(JSON.stringify(all.body.data.submissions.message)).not.toMatch(/hunter2|onerror/);
  });

  it("keeps sensitive values out of message groups, whatever punctuation their field names carry", async () => {
    // An ok submission, so nothing about it was held: only the field names say it's sensitive.
    const id = await seed({ owner: "punct@inbox.dev", ago: 4 * MIN, data: { "Card Number*": "4111111111111111", "pass word!": "hunter2", "Pass-Word": "s3cret", note: "hello there" } });
    const [row] = (await get<Page<AdminSubmissionItem>>(`/admin/activity/submissions?window=1h&form=${id}`)).body.data;
    expect(row!.contents.preview).toBe("hello there");
    const offenders = await get<Data<AdminOffendersDto>>(`/admin/activity/offenders?window=1h&form=${id}`);
    expect(offenders.body.data.submissions.message).toEqual([{ key: "hello there", count: 1 }]);
  });
});

describe("domain blocks on big mail providers", () => {
  it("are refused unless the domain is typed out again, with what it would cut off", async () => {
    await seed({ owner: "someone+1@outlook.com" });
    await seed({ owner: "someone.else@outlook.com" });
    const impact = await get<Data<{ domain: string; bigProvider: boolean; forms: number }>>("/admin/blocklist/impact?domain=@Outlook.com.");
    expect(impact.body.data).toEqual({ domain: "outlook.com", bigProvider: true, forms: 2, lists: 0 });

    const refused = await api<Err>("/admin/blocklist", { method: "POST", body: { type: "email_domain", value: "outlook.com" }, headers });
    expect(refused.status).toBe(422);
    expect(refused.body.error.code).toBe("confirm_required");
    expect(refused.body.error.message).toContain("cuts off 2 no-account forms");
    const wrong = await api<Err>("/admin/blocklist", { method: "POST", body: { type: "email_domain", value: "outlook.com", confirm: "hotmail.com" }, headers });
    expect(wrong.status).toBe(422);

    const ok = await api("/admin/blocklist", { method: "POST", body: { type: "email_domain", value: "outlook.com", confirm: "Outlook.com" }, headers });
    expect(ok.status).toBe(201);
    await api("/admin/blocklist", { method: "DELETE", body: { type: "email_domain", value: "outlook.com" }, headers });
    // Other domains need no confirmation.
    expect((await api("/admin/blocklist", { method: "POST", body: { type: "email_domain", value: "tiny-host.dev" }, headers })).status).toBe(201);
    await api("/admin/blocklist", { method: "DELETE", body: { type: "email_domain", value: "tiny-host.dev" }, headers });
  });
});

// Last, because the submission it makes would be the newest row in the activity tests above.
describe("site blocks on shared hosting suffixes", () => {
  it("are refused unless the suffix is typed out again, with how many forms it reaches", async () => {
    await seed({ owner: "pages-a@shared.dev", referrer: "https://alice.github.io/contact" });
    await seed({ owner: "pages-b@shared.dev", referrer: "https://bob.github.io/" });
    const impact = await get<Data<{ site: string; sharedSuffix: boolean; forms: number }>>("/admin/blocklist/impact?site=GitHub.io");
    expect(impact.body.data).toEqual({ site: "github.io", sharedSuffix: true, forms: 2, lists: 0 });

    const refused = await api<Err>("/admin/blocklist", { method: "POST", body: { type: "site", value: "https://github.io/" }, headers });
    expect([refused.status, refused.body.error.code]).toEqual([422, "confirm_required"]);
    expect(refused.body.error.message).toContain("2 forms");
    for (const suffix of ["co.uk", "pages.dev", "netlify.app", "vercel.app"]) {
      expect((await api<Err>("/admin/blocklist", { method: "POST", body: { type: "site", value: suffix }, headers })).body.error?.code, suffix).toBe("confirm_required");
    }

    expect((await api("/admin/blocklist", { method: "POST", body: { type: "site", value: "github.io", confirm: "github.io" }, headers })).status).toBe(201);
    await api("/admin/blocklist", { method: "DELETE", body: { type: "site", value: "github.io" }, headers });
    // One site on the suffix is an ordinary block.
    expect((await api("/admin/blocklist", { method: "POST", body: { type: "site", value: "alice.github.io" }, headers })).status).toBe(201);
    await api("/admin/blocklist", { method: "DELETE", body: { type: "site", value: "alice.github.io" }, headers });
  });
});

describe("the hourly cap", () => {
  it("reads the hourly cap on new no-account forms from the submit path's own counter", async () => {
    const http = mockFetch();
    const cap = getLimits(env).zeroSignupFormsPerHour;
    expect((await postJson("cap-reader@now.dev", { message: "hi" })).status).toBe(200);
    // The confirmation goes from work the post hands to waitUntil, so it can still be under way when the
    // answer arrives. Its count is taken before it's sent: once it's sent, the count is there to read.
    await waitFor(async () => http.emails().some((e) => e.to[0] === "cap-reader@now.dev"));
    const one = (await get<Data<AdminNowDto>>("/admin/now")).body.data;
    expect(one.hourlyCap).toMatchObject({ opened: 1, cap, warnAt: Math.floor(cap / 2), pausedUntil: null });
    // The confirmation email it sent counts against its inbox for today.
    expect(one.confirmInboxes).toContainEqual({ inbox: "cap-reader@now.dev", sent: 1 });
    expect(one.confirmInboxCap).toBe(getLimits(env).confirmationEmailsPerInboxPerDay);

    await env.DB.prepare("UPDATE usage_daily SET emails = ?1 WHERE scope = 'zero_signup_hour' AND day = ?2").bind(cap, hourKey(Date.now())).run();
    const full = (await get<Data<AdminNowDto>>("/admin/now")).body.data.hourlyCap;
    expect(full.opened).toBe(cap);
    expect(full.pausedUntil).toBe(full.hourStart + HOUR);
    expect(new Date(full.hourStart).toISOString().slice(0, 13)).toBe(hourKey(Date.now()));
  });
});

describe("lists in the console", () => {
  let noAccountList: string;
  let accountList: string;
  let form: string;
  let owner: { id: string };
  beforeAll(async () => {
    noAccountList = await seedList({ owner: "waitlist@lists-console.dev", ago: 3 * 86_400_000, people: 30, source: "https://launch.lists-console.dev/join", ipHash: ip(900) });
    owner = await createUser({ email: "maker@lists-console.dev" });
    accountList = await seedList({ userId: owner.id, ago: 20 * MIN, people: 2, source: "https://maker.lists-console.dev/" });
    form = await seed({ owner: "contact@lists-console.dev", ago: 15 * MIN, referrer: "https://launch.lists-console.dev/contact" });
  });

  it("tags every row with its kind and filters the forms page by it", async () => {
    const lists = await get<Page<AdminFormListItem>>("/admin/forms?q=lists-console.dev&kind=list");
    expect(lists.body.data.map((f) => f.id).sort()).toEqual([noAccountList, accountList].sort());
    const waitlist = lists.body.data.find((f) => f.id === noAccountList)!;
    expect(waitlist).toMatchObject({ kind: "list", people: 30, submissionsMonth: 0, lastSubmissionAt: null });
    expect(waitlist.lastSignUpAt).toBeGreaterThan(Date.now() - 2 * HOUR);

    const formsOnly = await get<Page<AdminFormListItem>>("/admin/forms?q=lists-console.dev&kind=form");
    expect(formsOnly.body.data.map((f) => f.id)).toEqual([form]);
    expect(formsOnly.body.data[0]).toMatchObject({ kind: "form", people: null, lastSignUpAt: null });

    expect((await get<Err>("/admin/forms?kind=newsletter")).status).toBe(422);
  });

  it("finds a list by the site people signed up from", async () => {
    const found = await get<Page<AdminFormListItem>>("/admin/forms?q=launch.lists-console.dev");
    expect(found.body.data.map((f) => f.id).sort()).toEqual([noAccountList, form].sort());
  });

  it("shows a list's sign-up activity in place of submissions, and never who signed up", async () => {
    const res = await get<Data<AdminFormDetailDto>>(`/admin/forms/${noAccountList}`);
    const { form: ref, list } = res.body.data;
    expect(ref.kind).toBe("list");
    expect(list).toMatchObject({ people: 30, cap: getLimits(env).subscribersPerUnclaimedList, sites: [{ site: "launch.lists-console.dev", signUps: 30 }] });
    expect(list!.daily).toHaveLength(14);
    expect(list!.daily.reduce((n, d) => n + d.signUps, 0)).toBe(30);
    expect(list!.last24h).toBeGreaterThan(0);
    expect(list!.last24h).toBeLessThanOrEqual(list!.last7d);
    expect(list!.last7d).toBe(30);
    expect(JSON.stringify(res.body)).not.toContain("signed-up.example");

    const pending = await seedList({ owner: "new@lists-console.dev", status: "pending_confirmation", people: 1 });
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${pending}`)).body.data.list!.cap).toBe(getLimits(env).subscribersPerUnconfirmedList);
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${accountList}`)).body.data.list!.cap).toBe(getLimits(env).subscribersPerList);
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${form}`)).body.data.list).toBeNull();
  });

  it("shows which fields a list's form asks for, by name only, and counts sign-ups in Right now", async () => {
    mockFetch();
    // A list of its own, so the counts the other tests here rely on stay as seeded.
    const fieldsList = (await createForm({ kind: "list", name: "Fields waitlist", userId: (await createUser({ email: "fields@lists-console.dev" })).id })).id;
    const post = async (body: Record<string, string>) => {
      const res = await SELF.fetch(`https://sendm8.test/l/${fieldsList}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": `198.51.100.${Math.floor(Math.random() * 250) + 1}` },
        body: JSON.stringify(body),
      });
      expect(res.status).toBe(200);
    };
    await post({ email: "ana@fields-console.dev", plan: "pro-plan-value", otp_code: "481516" });
    await post({ email: "lee@fields-console.dev", plan: "free-plan-value", Password: "hunter2-secret" });

    // The refused field is counted after the response: wait for it.
    let list: AdminFormDetailDto["list"] = null;
    let body = "";
    for (let i = 0; i < 30 && !list?.refusedFields.length; i++) {
      const res = await get<Data<AdminFormDetailDto>>(`/admin/forms/${fieldsList}`);
      list = res.body.data.list;
      body = JSON.stringify(res.body);
      if (!list?.refusedFields.length) await new Promise((r) => setTimeout(r, 50));
    }
    expect(list!.fields).toEqual([
      { name: "plan", signUps: 2, watch: false },
      { name: "otp_code", signUps: 1, watch: true },
    ]);
    expect(list!.refusedFields).toEqual([{ name: "password", signUps: 1 }]);
    // Names only: nothing anyone typed, and nobody's address.
    for (const typed of ["pro-plan-value", "481516", "hunter2", "ana@fields-console.dev"]) expect(body).not.toContain(typed);
    // Another list's refused fields don't leak into this one's, and a form has none.
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${noAccountList}`)).body.data.list).toMatchObject({ fields: [], refusedFields: [] });

    const now = await get<Data<AdminNowDto>>("/admin/now");
    const signUps = now.body.data.metrics.find((m) => m.key === "signUps")!;
    expect(signUps.label).toBe("List sign-ups");
    expect(signUps.hour).toBeGreaterThanOrEqual(2);
    expect(signUps.day).toBeGreaterThanOrEqual(signUps.hour!);
  });

  it("puts new lists in the new-forms feed, tagged, with the first sign-up's page and IP hash only", async () => {
    const feed = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=7d&kind=list&owner=waitlist@lists-console.dev`);
    expect(feed.body.data).toHaveLength(1);
    expect(feed.body.data[0]).toMatchObject({ form: { id: noAccountList, kind: "list" }, submissions: 0, people: 30 });
    expect(feed.body.data[0]!.first).toMatchObject({ referrer: "https://launch.lists-console.dev/join", site: "launch.lists-console.dev", ipHash: ip(900), country: null, userAgent: null });
    expect(JSON.stringify(feed.body)).not.toContain("signed-up.example");

    // The site and IP filters reach lists through their first sign-up.
    const bySite = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=7d&site=launch.lists-console.dev`);
    expect(bySite.body.data.map((r) => `${r.form.kind}:${r.form.id}`).sort()).toEqual([`form:${form}`, `list:${noAccountList}`].sort());
    const formsOnly = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=7d&site=launch.lists-console.dev&kind=form`);
    expect(formsOnly.body.data.map((r) => r.form.id)).toEqual([form]);
    expect(formsOnly.body.data[0]!.people).toBeNull();
  });

  it("counts unconfirmed lists apart in the bulk preview", async () => {
    await seedList({ owner: "bulk+1@lists-bulk.dev", status: "pending_confirmation", people: 1 });
    await seed({ owner: "bulk+2@lists-bulk.dev" });
    const preview = await get<Data<BulkDisablePreviewDto>>("/admin/bulk/preview?owner=lists-bulk.dev");
    expect(preview.body.data).toMatchObject({ matching: 2, matchingLists: 1 });
  });

  it("counts lists apart from forms in the pulse, growth, users and block impact", async () => {
    const pulse = (await get<Data<AdminPulseDto>>("/admin/pulse?days=7")).body.data;
    const lists = await env.DB.prepare("SELECT count(*) AS n, sum(subscriber_count) AS people FROM forms WHERE kind = 'list'").first<{ n: number; people: number }>();
    const formRows = await env.DB.prepare("SELECT count(*) AS n FROM forms WHERE kind = 'form'").first<{ n: number }>();
    expect(pulse.allTime).toMatchObject({ lists: lists!.n, people: lists!.people, forms: formRows!.n });
    // The 30 sign-ups of the waitlist, the account list's 2 and the pending list's 1 all fall in the last 7 days.
    expect(pulse.current.signUps).toBeGreaterThanOrEqual(33);
    expect(pulse.current.lists).toBeGreaterThanOrEqual(3);
    expect(pulse.daily.reduce((n, d) => n + d.lists, 0)).toBe(pulse.current.lists);
    const recent = pulse.recentForms.find((f) => f.id === accountList);
    if (recent) expect(recent).toMatchObject({ kind: "list", people: 2, submissions: 0 });
    // The funnel follows forms only: a list never gets a submission.
    const createdForms = await env.DB.prepare("SELECT count(*) AS n FROM forms WHERE kind = 'form' AND created_at >= ?1")
      .bind(Math.floor(Date.now() / 86_400_000) * 86_400_000 - 6 * 86_400_000)
      .first<{ n: number }>();
    expect(pulse.funnel.created).toBe(createdForms!.n);

    const growth = (await get<Data<AdminGrowthDto>>("/admin/growth")).body.data;
    expect(growth).toMatchObject({ lists: lists!.n, forms: formRows!.n });

    const users = await get<Page<AdminUserListItem>>("/admin/users?q=maker@lists-console.dev");
    expect(users.body.data[0]).toMatchObject({ forms: 0, lists: 1 });
    const user = await get<Data<AdminUserDetailDto>>(`/admin/users/${owner.id}`);
    expect(user.body.data.forms).toEqual([expect.objectContaining({ id: accountList, kind: "list", people: 2, channels: 0 })]);

    const impact = await get<Data<{ forms: number; lists: number }>>("/admin/blocklist/impact?domain=lists-console.dev");
    expect(impact.body.data).toMatchObject({ forms: 1, lists: 2 });
    const site = await get<Data<{ forms: number; lists: number }>>("/admin/blocklist/impact?site=lists-console.dev");
    expect(site.body.data).toMatchObject({ forms: 1, lists: 2 });
  });

  it("says when a report is about a list", async () => {
    await db().insert(abuseReports).values({ id: newId(), formId: noAccountList, reason: "spam", details: null, reporterEmail: null, ipHash: null, createdAt: Date.now() });
    const reports = await get<Data<AdminReportDto[]>>("/admin/reports");
    expect(reports.body.data.find((r) => r.form?.id === noAccountList)!.form).toMatchObject({ kind: "list" });
    const detail = await get<Data<AdminFormDetailDto>>(`/admin/forms/${noAccountList}`);
    expect(detail.body.data.reports[0]!.form).toMatchObject({ kind: "list" });
  });
});

describe("lists apart from forms in the console", () => {
  /** What a sign-up keeps about the person, and what they typed: none of it may reach an admin response. */
  const PRIVATE = ["signed-up.example", "Signed Up Person", "secret-typed-value", "777123"];
  const expectPrivate = (body: unknown) => {
    const text = JSON.stringify(body);
    for (const value of PRIVATE) expect(text, value).not.toContain(value);
  };

  let busy: string;
  let quiet: string;
  let accountList: string;
  let nearFull: string;
  let form: string;
  let maker: { id: string };
  beforeAll(async () => {
    busy = await seedList({ owner: "busy@apart.dev", ago: 2 * 86_400_000, people: 12, source: "https://join.apart.dev/waitlist?ref=x", ipHash: ip(700), fields: { plan: "secret-typed-value", otp_code: "777123" } });
    quiet = await seedList({ owner: "quiet@apart.dev", ago: 20 * 86_400_000, people: 0 });
    maker = await createUser({ email: "maker@apart.dev" });
    accountList = await seedList({ userId: maker.id, ago: HOUR, people: 3, source: "https://maker.apart.dev/" });
    await createForm({ userId: maker.id, name: "Maker contact" });
    // Unconfirmed, so its cap is subscribersPerUnconfirmedList: 90 of 100 is near its cap.
    nearFull = newFormId();
    await db().insert(forms).values({ id: nearFull, kind: "list", name: "Nearly full", ownerEmail: "full@apart.dev", ownerInbox: "full@apart.dev", status: "pending_confirmation", subscriberCount: 90, createdAt: Date.now() - 2 * HOUR });
    form = await seed({ owner: "contact@apart.dev", ago: 30 * MIN, referrer: "https://join.apart.dev/contact" });
    // The busy list's form also sent a password field, refused and counted (pipeline/list-watch.ts).
    await db().insert(usageDaily).values({ scope: REFUSED_FIELD_SCOPE, scopeId: `${busy}:password`, day: dayKey(Date.now()), emails: 2 });
  });

  it("gives lists their own tab: list-shaped rows, sorted and paged, and never who signed up", async () => {
    const res = await get<Page<AdminListListItem>>("/admin/lists?q=apart.dev");
    expect(res.status).toBe(200);
    // Lists only: the form on the same domain isn't here.
    expect(res.body.data.map((l) => l.id).sort()).toEqual([busy, quiet, accountList, nearFull].sort());
    expect(res.body.data.every((l) => l.kind === "list")).toBe(true);
    const row = res.body.data.find((l) => l.id === busy)!;
    expect(row).toMatchObject({
      people: 12,
      cap: getLimits(env).subscribersPerUnclaimedList,
      signUps7d: 12,
      site: "join.apart.dev",
      sites: 1,
      refusedFields: ["password"],
      watchFields: ["otp_code"],
    });
    expect(row.signUps24h).toBeGreaterThan(0);
    expect(row.signUps24h).toBeLessThan(12);
    expect(row.lastSignUpAt).toBeGreaterThan(Date.now() - HOUR);
    expect(res.body.data.find((l) => l.id === quiet)).toMatchObject({ people: 0, signUps7d: 0, lastSignUpAt: null, site: null, sites: 0, refusedFields: [], watchFields: [] });
    expect(res.body.data.find((l) => l.id === accountList)).toMatchObject({ cap: getLimits(env).subscribersPerList, people: 3 });
    expect(res.body.data.find((l) => l.id === nearFull)).toMatchObject({ cap: getLimits(env).subscribersPerUnconfirmedList, people: 90 });
    expectPrivate(res.body);

    // Most people first, one page at a time.
    const first = await get<Page<AdminListListItem>>("/admin/lists?q=apart.dev&sort=people&limit=2");
    expect(first.body.data.map((l) => l.id)).toEqual([nearFull, busy]);
    const next = await get<Page<AdminListListItem>>(`/admin/lists?q=apart.dev&sort=people&limit=2&cursor=${encodeURIComponent(first.body.nextCursor!)}`);
    expect(next.body.data.map((l) => l.id)).toEqual([accountList, quiet]);
    expect(next.body.nextCursor).toBeNull();
    // Busiest this week first.
    const week = await get<Page<AdminListListItem>>("/admin/lists?q=apart.dev&sort=week&limit=2");
    expect(week.body.data.map((l) => l.id)).toEqual([busy, accountList]);

    // A site finds the lists it sent sign-ups to; filters narrow; nonsense is refused.
    expect((await get<Page<AdminListListItem>>("/admin/lists?q=join.apart.dev")).body.data.map((l) => l.id)).toEqual([busy]);
    expect((await get<Page<AdminListListItem>>("/admin/lists?q=apart.dev&account=yes")).body.data.map((l) => l.id)).toEqual([accountList]);
    expect((await get<Page<AdminListListItem>>("/admin/lists?q=apart.dev&status=pending_confirmation")).body.data.map((l) => l.id)).toEqual([nearFull]);
    expect((await get<Err>("/admin/lists?sort=oldest")).status).toBe(422);
    expect((await get<Err>("/admin/lists?cursor=nonsense")).status).toBe(422);
  });

  it("feeds sign-ups with their site, IP hash, place and field names only", async () => {
    const res = await get<Page<AdminSignUpItem>>(`/admin/activity/signups?window=7d&form=${busy}&limit=5`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    const ids = res.body.data.map((s) => s.id);
    expect([...ids].sort().reverse()).toEqual(ids);
    expect(res.body.data[0]).toMatchObject({ position: 12, ipHash: ip(700), site: "join.apart.dev", fields: ["plan", "otp_code"], list: { id: busy, kind: "list", owner: "busy@apart.dev" } });
    // The page's hostname, never its address (which can carry what someone typed).
    expect(JSON.stringify(res.body)).not.toContain("ref=x");
    expectPrivate(res.body);
    const rest = await get<Page<AdminSignUpItem>>(`/admin/activity/signups?window=7d&form=${busy}&limit=10&cursor=${res.body.nextCursor}`);
    expect(rest.body.data.map((s) => s.position)).toEqual([7, 6, 5, 4, 3, 2, 1]);

    const count = async (q: string) => (await get<Page<AdminSignUpItem>>(`/admin/activity/signups?limit=100&${q}`)).body.data.length;
    expect(await count("window=7d&site=apart.dev")).toBe(15);
    expect(await count("window=7d&site=maker.apart.dev")).toBe(3);
    expect(await count(`window=7d&ip=${ip(700).slice(0, 10)}`)).toBe(12);
    expect(await count("window=7d&owner=busy@apart.dev")).toBe(12);
    expect(await count("window=7d&owner=maker@apart.dev")).toBe(3);
    expect(await count("window=7d&account=yes&site=apart.dev")).toBe(3);
    // Sign-ups keep no country; a wide scan is refused as for submissions.
    expect((await get<Err>("/admin/activity/signups?country=GB")).status).toBe(422);
    expect((await get<Err>("/admin/activity/signups?window=30d&site=apart.dev")).body.error.code).toBe("window_too_wide");
  });

  it("groups sign-ups by list, IP hash and site in the offenders", async () => {
    const res = await get<Data<AdminOffendersDto>>("/admin/activity/offenders?window=7d&site=apart.dev");
    const { signUps } = res.body.data;
    expect(signUps.total).toBe(15);
    expect(signUps.list[0]).toEqual({ key: busy, count: 12, label: "busy@apart.dev" });
    expect(signUps.ip[0]).toEqual({ key: ip(700), count: 12 });
    expect(signUps.site.map((g) => [g.key, g.count])).toEqual([
      ["join.apart.dev", 12],
      ["maker.apart.dev", 3],
    ]);
    expectPrivate(res.body);
    // A country filter has no sign-ups to group, and doesn't fail the rest.
    const country = await get<Data<AdminOffendersDto>>("/admin/activity/offenders?window=7d&country=GB");
    expect(country.status).toBe(200);
    expect(country.body.data.signUps.total).toBe(0);
  });

  it("counts new forms and new lists apart in Right now", async () => {
    const metrics = (await get<Data<AdminNowDto>>("/admin/now")).body.data.metrics;
    expect(metrics.map((m) => m.key)).toEqual(["forms", "formsNoAccount", "submissions", "lists", "listsNoAccount", "signUps", "spam", "confirmations", "emails"]);
    const by = Object.fromEntries(metrics.map((m) => [m.key, m]));
    expect(by.forms!.label).toBe("New forms");
    expect(by.lists!.label).toBe("New lists");
    const made = await env.DB.prepare(
      "SELECT sum(kind = 'form') AS forms, sum(kind = 'list') AS lists, sum(kind = 'list' AND user_id IS NULL) AS listsNoAccount FROM forms WHERE created_at >= ?1",
    )
      .bind(Date.now() - 86_400_000)
      .first<{ forms: number; lists: number; listsNoAccount: number }>();
    expect(by.forms!.day).toBe(made!.forms);
    expect(by.lists!.day).toBe(made!.lists);
    expect(by.listsNoAccount!.day).toBe(made!.listsNoAccount);
  });

  it("gives the overview a pulse of its own for lists", async () => {
    const res = await get<Data<AdminListPulseDto>>("/admin/pulse/lists?days=30");
    expect(res.status).toBe(200);
    const p = res.body.data;
    const all = await env.DB.prepare(
      "SELECT count(*) AS lists, sum(subscriber_count) AS people, sum(user_id IS NULL) AS noAccountLists FROM forms WHERE kind = 'list'",
    ).first<{ lists: number; people: number; noAccountLists: number }>();
    expect(p.allTime).toMatchObject(all!);
    expect(p.allTime.nearCap).toBeGreaterThanOrEqual(1);
    expect(p.daily).toHaveLength(30);
    expect(p.daily.reduce((n, d) => n + d.signUps, 0)).toBe(p.current.signUps);
    expect(p.daily.reduce((n, d) => n + d.lists, 0)).toBe(p.current.lists);
    const since = Math.floor(Date.now() / 86_400_000) * 86_400_000 - 29 * 86_400_000;
    const created = await env.DB.prepare("SELECT count(*) AS n, sum(subscriber_count >= 10) AS sized FROM forms WHERE kind = 'list' AND created_at >= ?1").bind(since).first<{ n: number; sized: number }>();
    expect(p.funnel).toMatchObject({ created: created!.n, sized: created!.sized });
    expect(p.funnelSize).toBe(10);
    expect(p.current.activeLists).toBeGreaterThanOrEqual(2);
    expect(p.growing.find((l) => l.id === busy)).toMatchObject({ signUps: 12, people: 12, owner: "busy@apart.dev", site: "join.apart.dev" });
    expect(p.nearCap.map((l) => l.id)).toContain(nearFull);
    expect(p.nearCap.find((l) => l.id === nearFull)).toMatchObject({ people: 90, cap: getLimits(env).subscribersPerUnconfirmedList, account: false });
    expect(p.biggest.map((l) => l.id)).toContain(busy);
    expect(p.biggest.find((l) => l.id === busy)).toMatchObject({ site: "join.apart.dev" });
    expect(p.recent.every((l) => typeof l.people === "number")).toBe(true);
    // Each table keeps its own order.
    const people = p.biggest.map((l) => l.people);
    expect(people).toEqual([...people].sort((a, b) => b - a));
    const made = p.recent.map((l) => l.createdAt);
    expect(made).toEqual([...made].sort((a, b) => b - a));
    expect(p.sites.find((s) => s.site === "join.apart.dev")).toMatchObject({ signUps: 12, lists: 1 });
    expectPrivate(res.body);

    // The pulse's own newest table is forms only now; its lists are here.
    const pulse = (await get<Data<AdminPulseDto>>("/admin/pulse?days=7")).body.data;
    const listIds = new Set((await env.DB.prepare("SELECT id FROM forms WHERE kind = 'list'").all<{ id: string }>()).results.map((r) => r.id));
    expect(pulse.recentForms.some((f) => listIds.has(f.id))).toBe(false);
  });

  it("breaks down sign-ups by host, and counts today's busiest lists", async () => {
    const hosts = (await get<Data<AdminHostsDto>>("/admin/hosts")).body.data;
    const custom = hosts.lists.groups.find((g) => g.group === "Custom domain")!;
    expect(custom.signUps30d).toBeGreaterThanOrEqual(15);
    expect(custom.lists30d).toBeGreaterThanOrEqual(2);
    expect(hosts.lists.total.signUps90d).toBeGreaterThanOrEqual(hosts.lists.total.signUps30d);
    // The forms' table reads as before.
    expect(hosts.total.submissions).toBeGreaterThan(0);

    const usage = (await get<Data<AdminUsageDto>>("/admin/usage")).body.data;
    const today = await env.DB.prepare("SELECT count(*) AS n FROM subscribers WHERE created_at >= ?1").bind(Math.floor(Date.now() / 86_400_000) * 86_400_000).first<{ n: number }>();
    expect(usage.signUps).toBe(today!.n);
    expect(usage.topLists.reduce((n, l) => n + l.signUps, 0)).toBeLessThanOrEqual(usage.signUps);
    if (usage.signUps) expect(usage.topLists[0]!.signUps).toBeGreaterThan(0);
  });

  it("shows an account's lists apart, with their people against the account's cap", async () => {
    const users = await get<Page<AdminUserListItem>>("/admin/users?q=maker@apart.dev");
    expect(users.body.data[0]).toMatchObject({ forms: 1, lists: 1, people: 3 });
    const user = (await get<Data<AdminUserDetailDto>>(`/admin/users/${maker.id}`)).body;
    expect(user.data.lists).toEqual({ people: 3, cap: getLimits(env).subscribersPerUser });
    expect(user.data.forms.find((f) => f.id === accountList)).toMatchObject({ kind: "list", people: 3, cap: getLimits(env).subscribersPerList, signUps7d: 3 });
    expect(user.data.forms.find((f) => f.kind === "form")).toMatchObject({ people: null, cap: null, signUps7d: null });
    expectPrivate(user);

    const detail = (await get<Data<AdminFormDetailDto>>(`/admin/forms/${accountList}`)).body.data;
    expect(detail.list!.account).toEqual({ lists: 1, people: 3, cap: getLimits(env).subscribersPerUser });
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${busy}`)).body.data.list!.account).toBeNull();
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${form}`)).body.data.list).toBeNull();
  });
});

describe("endpoints a test post opened", () => {
  // Dec 2026: a script opened 20 endpoints with test posts, which store no message, and the console had
  // no request to show or block for any of them.
  let email: string;
  let formId: string;
  let ipHash: string;
  beforeAll(async () => {
    mockFetch();
    email = `sales+x-attachment-1-y${Date.now()}@burst-target.dev`;
    const res = await SELF.fetch(`https://sendm8.test/f/${email}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": "203.0.113.77", "user-agent": "python-requests/2.31" },
      body: JSON.stringify({ name: "x", message: "y", _test: true }),
      cf: { country: "ID" },
    });
    expect(res.status).toBe(200);
    const row = await db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
    formId = row!.id;
    ipHash = row!.settings.opener!.ipHash!;
    vi.restoreAllMocks();
  });

  it("show the post's request in the new-forms feed, tagged as a test post, and the IP filter finds them", async () => {
    const page = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&owner=${encodeURIComponent(email)}`);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.data[0]).toMatchObject({ submissions: 0, first: { ipHash, country: "ID", userAgent: "python-requests/2.31", referrer: null, site: null, test: true } });

    const byIp = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&ip=${ipHash.slice(0, 8)}`);
    expect(byIp.body.data.map((f) => f.form.id)).toEqual([formId]);
    expect((await get<Page<AdminNewFormItem>>("/admin/activity/forms?window=1h&country=ID")).body.data.map((f) => f.form.id)).toContain(formId);
  });

  it("count in the offender groups and the bulk action by IP hash", async () => {
    const groups = (await get<Data<AdminOffendersDto>>(`/admin/activity/offenders?window=1h&country=ID`)).body.data;
    expect(groups.forms.ip).toEqual([{ key: ipHash, count: 1, unconfirmed: 1 }]);
    expect(groups.forms.country).toEqual([{ key: "ID", count: 1, unconfirmed: 1 }]);
    const preview = (await get<Data<BulkDisablePreviewDto>>(`/admin/bulk/preview?window=1h&ip=${ipHash}`)).body.data;
    expect(preview.matching).toBe(1);
  });

  it("say where each new form was made, so the console never calls an endpoint a dashboard form", async () => {
    const owner = await createUser({ email: `maker${Date.now()}@made-via.dev` });
    const dashboard = await createForm({ userId: owner.id });
    const claimed = await createForm({ userId: owner.id, ownerEmail: owner.email, ownerInbox: owner.email, status: "active" });
    const made = async (id: string) => (await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&form=${id}`)).body.data[0]!.madeVia;
    expect([await made(formId), await made(dashboard.id), await made(claimed.id)]).toEqual(["address", "dashboard", "address"]);
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${dashboard.id}`)).body.data.form.madeVia).toBe("dashboard");
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${claimed.id}`)).body.data.form.madeVia).toBe("address");
  });

  it("give the form's page the request that opened it", async () => {
    const detail = (await get<Data<AdminFormDetailDto>>(`/admin/forms/${formId}`)).body.data;
    expect(detail.opener).toMatchObject({ ipHash, country: "ID", test: true });
    expect(detail.form.madeVia).toBe("address");
    // A form with messages, or made in the dashboard, has none.
    expect((await get<Data<AdminFormDetailDto>>(`/admin/forms/${(await createForm()).id}`)).body.data.opener).toBeNull();
  });

  it("show a first message instead, once one is stored", async () => {
    mockFetch();
    expect((await postJson(email, { message: "A real question" }, { "user-agent": "Mozilla/5.0 Test" })).status).toBe(200);
    vi.restoreAllMocks();
    const page = await get<Page<AdminNewFormItem>>(`/admin/activity/forms?window=1h&owner=${encodeURIComponent(email)}`);
    expect(page.body.data[0]!.first).toMatchObject({ userAgent: "Mozilla/5.0 Test" });
    expect(page.body.data[0]!.first).not.toHaveProperty("test");
  });
});
