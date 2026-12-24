import type { AdminRefusedDto } from "@sendm8/shared";
import { env } from "cloudflare:workers";
import { and, eq, inArray } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { blocklist, usageDaily } from "../src/db/schema";
import { dayKey } from "../src/lib/time";
import { countFormRefusal, countRefusal, REFUSED_DAILY_CAP, REFUSED_FORM_DAILY_CAP, REFUSED_FORM_SCOPE, REFUSED_FORMS_DAILY_CAP, REFUSED_FORMS_TOTAL_SCOPE, REFUSED_SCOPE, refusalKind } from "../src/pipeline/refusals";
import { api, createForm, createUser, db, postForm, postJson, signIn, waitFor } from "./helpers";

type Data<T> = { data: T };

const BROWSER = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15", referer: "https://elsewhere.dev/contact" };

const count = async (key: string, scope = REFUSED_SCOPE) =>
  (
    await db()
      .select({ n: usageDaily.emails })
      .from(usageDaily)
      .where(and(eq(usageDaily.scope, scope), eq(usageDaily.scopeId, key), eq(usageDaily.day, dayKey(Date.now()))))
      .get()
  )?.n;

beforeEach(async () => {
  await db().delete(usageDaily).where(inArray(usageDaily.scope, [REFUSED_SCOPE, REFUSED_FORM_SCOPE, REFUSED_FORMS_TOTAL_SCOPE]));
});

describe("counting refused submissions", () => {
  it("counts each refusal by code and by browser or script", async () => {
    const form = await createForm({ allowedOrigins: ["yourstudio.com"] });
    await postForm(form.id, { message: "hi" }, BROWSER);
    await postForm(form.id, { message: "hi" }, BROWSER);
    await postJson(`owner@yopmail.com`, { message: "hi" }, { "user-agent": "curl/8.7.1" });
    await postJson(form.id, { email: "not an address" }, { origin: "https://yourstudio.com" });

    expect(await waitFor(async () => (await count("origin_not_allowed:browser")) === 2 && 2)).toBe(2);
    expect(await waitFor(() => count("disposable_endpoint:script"))).toBe(1);
    expect(await waitFor(() => count("invalid_fields:script"))).toBe(1);
    expect(await count("origin_not_allowed:script")).toBeUndefined();
  });

  it("leaves out what a flood produces", async () => {
    await db().insert(blocklist).values({ type: "email_domain", value: "flood.dev", createdAt: Date.now() });
    const form = await createForm();
    expect((await postJson(form.id, { email: "bot@flood.dev" })).status).toBe(403);
    // Something counted afterwards, so the refusal before it has had its chance to be written.
    await postJson("zzzzzzzzzz", { a: "b" });
    await waitFor(() => count("form_not_found:script"));
    expect(await count("blocked:script")).toBeUndefined();
  });

  it("stops each count at the daily cap", async () => {
    const day = dayKey(Date.now());
    await db().insert(usageDaily).values({ scope: REFUSED_SCOPE, scopeId: "quota_exceeded:browser", day, emails: REFUSED_DAILY_CAP - 1 });
    for (let i = 0; i < 3; i++) await countRefusal(env, "quota_exceeded", "browser");
    expect(await count("quota_exceeded:browser")).toBe(REFUSED_DAILY_CAP);
  });

  it("tells a browser from a script as the confirmation email does", () => {
    expect(refusalKind(new Headers(BROWSER))).toBe("browser");
    expect(refusalKind(new Headers({ "user-agent": BROWSER["user-agent"] }))).toBe("script");
    expect(refusalKind(new Headers({ "user-agent": "node", referer: "https://elsewhere.dev/" }))).toBe("script");
  });
});

describe("counting refused submissions per form", () => {
  const formCount = (key: string) => count(key, REFUSED_FORM_SCOPE);
  const formRows = () => db().select().from(usageDaily).where(eq(usageDaily.scope, REFUSED_FORM_SCOPE));

  it("counts a refusal made before the form is looked up, by form ID and by email endpoint", async () => {
    const owner = "toolong@refusals.dev";
    const form = await createForm({ ownerEmail: owner, userId: null });
    const tooLong = { log: "x".repeat(11 * 1024) };
    expect((await postJson(form.id, tooLong)).status).toBe(413);
    expect((await postJson(owner, tooLong)).status).toBe(413);
    expect(await waitFor(async () => (await formCount(`${form.id}:field_too_large:script`)) === 2 && 2)).toBe(2);
  });

  it("writes nothing for an endpoint that has no form", async () => {
    await postJson("zzzzzzzzzz", { log: "x".repeat(11 * 1024) });
    await postJson("nobody@refusals.dev", { log: "x".repeat(11 * 1024) });
    await waitFor(async () => (await count("field_too_large:script")) === 2);
    await countFormRefusal(env, "zzzzzzzzzz", "field_too_large", "script");
    await countFormRefusal(env, "nobody@refusals.dev", "field_too_large", "script");
    expect(await formRows()).toEqual([]);
    expect(await count("all", REFUSED_FORMS_TOTAL_SCOPE)).toBeUndefined();
  });

  it("leaves out what a flood produces", async () => {
    const form = await createForm();
    await countFormRefusal(env, form.id, "rate_limited", "script");
    await countFormRefusal(env, form.id, "blocked", "script");
    expect(await formRows()).toEqual([]);
  });

  it("stops at a form's daily cap, and at the cap across forms", async () => {
    // Days of their own: an isolate remembers which counts are full.
    const [one, all] = [Date.UTC(2031, 0, 1), Date.UTC(2031, 0, 2)];
    const form = await createForm();
    const at = async (now: number) => (await formRows()).find((row) => row.day === dayKey(now))?.emails;
    await db().insert(usageDaily).values({ scope: REFUSED_FORM_SCOPE, scopeId: `${form.id}:quota_exceeded:browser`, day: dayKey(one), emails: REFUSED_FORM_DAILY_CAP - 1 });
    for (let i = 0; i < 3; i++) await countFormRefusal(env, form.id, "quota_exceeded", "browser", one);
    expect(await at(one)).toBe(REFUSED_FORM_DAILY_CAP);

    await db().insert(usageDaily).values({ scope: REFUSED_FORMS_TOTAL_SCOPE, scopeId: "all", day: dayKey(all), emails: REFUSED_FORMS_DAILY_CAP - 1 });
    for (let i = 0; i < 3; i++) await countFormRefusal(env, form.id, "quota_exceeded", "browser", all);
    expect(await at(all)).toBe(1);
  });
});

describe("refused submissions in the admin console", () => {
  let admin: Record<string, string>;
  beforeAll(async () => {
    admin = (await signIn((await createUser({ email: "boss@sendm8.test" })).id)).headers;
  });

  it("lists the forms with the most refusals, without deleted ones", async () => {
    const day = (ago: number) => dayKey(Date.now() - ago * 86_400_000);
    const user = await createUser({ email: "account@refusals.dev" });
    const open = await createForm({ ownerEmail: "open@refusals.dev", userId: null, name: "Open" });
    const claimed = await createForm({ userId: user.id, name: "Claimed" });
    const row = (scopeId: string, ago: number, emails: number) => ({ scope: REFUSED_FORM_SCOPE, scopeId, day: day(ago), emails });
    await db()
      .insert(usageDaily)
      .values([
        row(`${open.id}:quota_exceeded:browser`, 0, 7),
        row(`${open.id}:quota_exceeded:browser`, 2, 5),
        row(`${open.id}:quota_exceeded:browser`, 14, 90),
        row(`${claimed.id}:field_too_large:script`, 1, 3),
        row("gonegonego:field_too_large:script", 0, 99),
      ]);
    const { forms, formCap } = (await api<Data<AdminRefusedDto>>("/admin/refused", { headers: admin })).body.data;
    expect(formCap).toBe(REFUSED_FORM_DAILY_CAP);
    expect(forms).toEqual([
      { formId: open.id, name: "Open", owner: "open@refusals.dev", hasAccount: false, code: "quota_exceeded", kind: "browser", today: 7, total: 12, lastDay: day(0) },
      { formId: claimed.id, name: "Claimed", owner: "account@refusals.dev", hasAccount: true, code: "field_too_large", kind: "script", today: 0, total: 3, lastDay: day(1) },
    ]);
  });

  it("shows the last 14 days by code, browser and script apart, to admins only", async () => {
    const day = (ago: number) => dayKey(Date.now() - ago * 86_400_000);
    await db()
      .insert(usageDaily)
      .values([
        { scope: REFUSED_SCOPE, scopeId: "origin_not_allowed:browser", day: day(0), emails: 4 },
        { scope: REFUSED_SCOPE, scopeId: "origin_not_allowed:browser", day: day(13), emails: 1 },
        { scope: REFUSED_SCOPE, scopeId: "origin_not_allowed:browser", day: day(14), emails: 50 },
        { scope: REFUSED_SCOPE, scopeId: "invalid_fields:script", day: day(1), emails: 2 },
      ]);
    const res = await api<Data<AdminRefusedDto>>("/admin/refused", { headers: admin });
    expect(res.status).toBe(200);
    const { days, rows, cap } = res.body.data;
    expect(days).toHaveLength(14);
    expect(days.at(-1)).toBe(day(0));
    expect(cap).toBe(REFUSED_DAILY_CAP);
    expect(rows).toEqual([
      { code: "origin_not_allowed", kind: "browser", counts: [1, ...Array(12).fill(0), 4], total: 5 },
      { code: "invalid_fields", kind: "script", counts: [...Array(12).fill(0), 2, 0], total: 2 },
    ]);

    const someone = (await signIn()).headers;
    expect((await api("/admin/refused", { headers: someone })).status).toBe(404);
  });
});
