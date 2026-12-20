import type {
  AdminFormDetailDto,
  AdminFormListItem,
  AdminGrowthDto,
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
import { beforeAll, describe, expect, it } from "vitest";
import { formsQuery, hostSql, parseFilters, siteOf, submissionsQuery } from "../src/admin/activity";
import { deleteUnclaimedForm } from "../src/routes/api/admin-console";
import { inboxKey } from "../src/lib/email-address";
import { abuseReports, emailAddresses, forms, submissions, subscribers } from "../src/db/schema";
import { newFormId, newId } from "../src/lib/ids";
import { getLimits } from "../src/config";
import { claimSystemEmail } from "../src/email/budget";
import { hourKey } from "../src/lib/time";
import { addChannel, api, createForm, createUser, db, DISCORD_URL, mockFetch, postJson, signIn } from "./helpers";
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
    mockFetch();
    const cap = getLimits(env).zeroSignupFormsPerHour;
    expect((await postJson("cap-reader@now.dev", { message: "hi" })).status).toBe(200);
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
  /** A list as if made `ago` ms ago, with `people` sign-ups spread over the last few days. */
  async function seedList(s: { owner?: string; userId?: string | null; status?: "active" | "pending_confirmation"; ago?: number; people?: number; source?: string; ipHash?: string }) {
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
        .values({ id: ulid(at).toLowerCase(), listId: id, email: `person${i}@signed-up.example`, inbox: `person${i}@signed-up.example`, position: i + 1, source: s.source ?? null, ipHash: s.ipHash ?? null, createdAt: at });
    }
    return id;
  }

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
