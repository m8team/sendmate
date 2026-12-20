import type { AdminRefusedDto } from "@sendm8/shared";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { blocklist, usageDaily } from "../src/db/schema";
import { dayKey } from "../src/lib/time";
import { countRefusal, REFUSED_DAILY_CAP, REFUSED_SCOPE, refusalKind } from "../src/pipeline/refusals";
import { api, createForm, createUser, db, postForm, postJson, signIn, waitFor } from "./helpers";

type Data<T> = { data: T };

const BROWSER = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15", referer: "https://elsewhere.dev/contact" };

const count = async (key: string) =>
  (
    await db()
      .select({ n: usageDaily.emails })
      .from(usageDaily)
      .where(and(eq(usageDaily.scope, REFUSED_SCOPE), eq(usageDaily.scopeId, key), eq(usageDaily.day, dayKey(Date.now()))))
      .get()
  )?.n;

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, REFUSED_SCOPE));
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

describe("refused submissions in the admin console", () => {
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
    const admin = (await signIn((await createUser({ email: "boss@sendm8.test" })).id)).headers;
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
