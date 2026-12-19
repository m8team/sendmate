import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forms, usageDaily } from "../src/db/schema";
import { newEndpointsPause, setNewEndpointsPause } from "../src/lib/switches";
import { hourKey } from "../src/lib/time";
import { createForm, db, mockFetch, postForm, postJson } from "./helpers";

type Err = { ok: false; error: { code: string; message: string } };

afterEach(async () => {
  vi.restoreAllMocks();
  await setNewEndpointsPause(env, false, { by: "test" });
});

describe("pausing new email endpoints", () => {
  it("refuses a submission that would create a new no-account form, with a clear error", async () => {
    mockFetch();
    const state = await setNewEndpointsPause(env, true, { reason: "plus-alias flood", by: "boss@sendm8.test" });
    expect(await newEndpointsPause(env)).toEqual(state);

    const owner = "brand-new@paused-inbox.dev";
    const res = await postJson(owner, { message: "hello" });
    expect(res.status).toBe(503);
    expect((await res.json<Err>()).error).toEqual({
      code: "new_endpoints_paused",
      message: "New email endpoints are paused for now, so this message wasn't sent. Please try again later.",
    });
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, owner)).get()).toBeUndefined();

    // A browser post gets a page in the visitor's language.
    const page = await postForm("another@paused-inbox.dev", { message: "hi" }, { "accept-language": "fr" });
    expect(page.status).toBe(503);
    expect(await page.text()).toContain("Les nouvelles adresses de réception sont suspendues");
  });

  it("uses up no hourly count, and still gives a honeypot hit its silent fake success", async () => {
    mockFetch();
    await setNewEndpointsPause(env, true, { by: "boss@sendm8.test" });
    expect((await postJson("refused@paused-inbox.dev", { message: "hi" })).status).toBe(503);
    const bot = await postJson("bot@paused-inbox.dev", { _gotcha: "bot", message: "hi" });
    expect(bot.status).toBe(200);
    const hour = await db()
      .select()
      .from(usageDaily)
      .where(and(eq(usageDaily.scope, "zero_signup_hour"), eq(usageDaily.day, hourKey(Date.now()))))
      .get();
    expect(hour?.emails ?? 0).toBe(0);
  });

  it("leaves existing endpoints and account forms working", async () => {
    mockFetch();
    const owner = "existing@paused-inbox.dev";
    expect((await postJson(owner, { message: "first" })).status).toBe(200);
    const accountForm = await createForm();

    await setNewEndpointsPause(env, true, { by: "boss@sendm8.test" });
    expect((await postJson(owner, { message: "second" })).status).toBe(200);
    expect((await postJson(accountForm.id, { message: "hi" })).status).toBe(200);
  });

  it("lets new endpoints through again once it's off", async () => {
    mockFetch();
    await setNewEndpointsPause(env, true, { by: "boss@sendm8.test" });
    await setNewEndpointsPause(env, false, { by: "boss@sendm8.test" });
    expect(await newEndpointsPause(env)).toBeNull();
    expect((await postJson("after-pause@paused-inbox.dev", { message: "hi" })).status).toBe(200);
  });
});
