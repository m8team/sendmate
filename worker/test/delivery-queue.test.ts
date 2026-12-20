import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Delivery, SubmissionMeta } from "@sendm8/shared";
import { SELF } from "cloudflare:test";
import { retryDueDeliveries } from "../src/cron";
import { channels, submissions } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { withQueryBudget } from "../src/lib/query-budget";
import { NEW_FORM_GRACE_MS } from "../src/pipeline/ai-spam";
import { DELIVERY_LEASE_MS } from "../src/pipeline/deliver";
import { deliverMany } from "../src/pipeline/deliver-many";
import { dispatchStored } from "../src/pipeline/zero-signup";
import { addChannel, createForm, db, DISCORD_URL, getSubmission, mockFetch, postForm, postJson, waitFor } from "./helpers";

// The tests share a database: each starts with nothing queued from the last.
beforeEach(async () => {
  await db().update(submissions).set({ retryAt: null });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const withAi = (score: number) => {
  const run = vi.fn(async () => ({ response: String(score) }));
  return { aiEnv: { ...env, AI: { run } as unknown as Ai } as Env, run };
};

const meta = (extra: Partial<SubmissionMeta> = {}): SubmissionMeta => ({ ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [], ...extra });

/** An active form past its first day (when the model may bin on its own), with a Discord channel. */
async function activeForm() {
  const form = await createForm({ settings: { aiSpamScoring: true }, createdAt: Date.now() - 3 * NEW_FORM_GRACE_MS });
  await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
  return form;
}

async function queued(formId: string, opts: { retryAt?: number | null; meta?: Partial<SubmissionMeta>; deliveries?: Delivery[] } = {}) {
  const id = newId();
  await db()
    .insert(submissions)
    .values({ id, formId, data: { message: "Guaranteed page one rankings" }, meta: meta(opts.meta), status: "ok", deliveries: opts.deliveries ?? [], retryAt: opts.retryAt === undefined ? Date.now() - 1 : opts.retryAt, createdAt: Date.now() - 60_000 });
  return id;
}

describe("the retry cron", () => {
  it("runs the AI check a message's first dispatch never got to, and doesn't deliver it if it's spam", async () => {
    const http = mockFetch();
    const form = await activeForm();
    const id = await queued(form.id);
    const { aiEnv, run } = withAi(97);

    await retryDueDeliveries(aiEnv, Date.now());

    expect(run).toHaveBeenCalledTimes(1);
    expect(await getSubmission(id)).toMatchObject({ status: "spam", retryAt: null, deliveries: [] });
    expect(http.to("discord.com")).toHaveLength(0);
  });

  it("delivers a message the check passes", async () => {
    const http = mockFetch();
    const form = await activeForm();
    const id = await queued(form.id);
    const { aiEnv } = withAi(5);

    await retryDueDeliveries(aiEnv, Date.now());

    const row = await getSubmission(id);
    expect(row).toMatchObject({ status: "ok", retryAt: null });
    expect(row?.meta.spamReasons).toEqual(["ai:5"]);
    expect(row?.deliveries).toEqual([expect.objectContaining({ status: "sent" })]);
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("doesn't check again what the model already scored, a retry, or what the owner rescued from spam", async () => {
    const http = mockFetch();
    const form = await activeForm();
    const channel = await db().select().from(channels).where(eq(channels.formId, form.id)).get();
    const scored = await queued(form.id, { meta: { spamReasons: ["ai:20"] } });
    const retry = await queued(form.id, { deliveries: [{ channelId: channel!.id, status: "failed", attempts: 1, error: "500", at: Date.now() - 60_000 }] });
    const rescued = await queued(form.id, { meta: { ownerVerdict: "not_spam" } });
    const { aiEnv, run } = withAi(99);

    await retryDueDeliveries(aiEnv, Date.now());

    expect(run).not.toHaveBeenCalled();
    for (const id of [scored, retry, rescued]) expect(await getSubmission(id)).toMatchObject({ status: "ok", retryAt: null });
    expect(http.to("discord.com")).toHaveLength(3);
  });
});

/**
 * A Discord channel whose first delivery hangs until `release()`, like a dispatch the runtime stops
 * partway. Later deliveries (the cron's) go through.
 */
function stuckFirstDelivery() {
  let release!: () => void;
  const stuck = new Promise<void>((resolve) => (release = resolve));
  let calls = 0;
  const http = mockFetch((req) => (new URL(req.url).hostname === "discord.com" && ++calls === 1 ? stuck.then(() => new Response(null, { status: 204 })) : undefined));
  return { http, release, reached: () => waitFor(async () => calls >= 1) };
}

describe("overlapping cron runs", () => {
  it("can't both deliver the same message", async () => {
    const { http, release, reached } = stuckFirstDelivery();
    const form = await activeForm();
    const id = await queued(form.id, { meta: { spamReasons: ["ai:1"] } });
    const now = Date.now();

    const first = retryDueDeliveries(env, now);
    await reached();
    // A second run while the first is still delivering finds it leased.
    expect(await retryDueDeliveries(env, now + 60_000)).toBe(0);
    release();
    expect(await first).toBe(1);
    expect(await getSubmission(id)).toMatchObject({ retryAt: null, deliveries: [expect.objectContaining({ status: "sent" })] });
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("leaves what a run claimed but had no room for due at the next run", async () => {
    mockFetch();
    const form = await activeForm();
    const ids = [await queued(form.id, { meta: { spamReasons: ["ai:1"] } }), await queued(form.id, { meta: { spamReasons: ["ai:1"] } })];
    const now = Date.now();
    // After the claim, room for one delivery.
    const budget = withQueryBudget(env, 50, 50 - 5 - 1 - 15);
    expect(await retryDueDeliveries(env, now, budget)).toBe(1);
    const rows = await Promise.all(ids.map(getSubmission));
    expect(rows.map((r) => r?.retryAt).sort()).toEqual([now, null].sort());
  });
});

describe("a stored message", () => {
  it("is queued for the cron when it's stored, a lease ahead, and the cron delivers it if the dispatch never finishes", async () => {
    const { http, release, reached } = stuckFirstDelivery();
    const form = await createForm();
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });

    const { id } = await (await postJson(form.id, { message: "hi" })).json<{ id: string }>();
    await reached();
    const row = (await getSubmission(id))!;
    expect(row).toMatchObject({ retryAt: row.createdAt + DELIVERY_LEASE_MS, deliveries: [] });

    // Not while the dispatch could still be running.
    expect(await retryDueDeliveries(env, row.createdAt + DELIVERY_LEASE_MS - 1)).toBe(0);
    expect(await retryDueDeliveries(env, row.createdAt + DELIVERY_LEASE_MS)).toBe(1);
    expect(await getSubmission(id)).toMatchObject({ retryAt: null, deliveries: [expect.objectContaining({ status: "sent", attempts: 1 })] });
    expect(http.to("discord.com")).toHaveLength(2);
    release();
  });

  it("comes off the queue when its dispatch finishes", async () => {
    mockFetch();
    const form = await createForm();
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const { id } = await (await postJson(form.id, { message: "hi" })).json<{ id: string }>();
    const row = await waitFor(async () => {
      const r = await getSubmission(id);
      return r?.deliveries.length ? r : undefined;
    });
    expect(row.retryAt).toBeNull();
  });

  it("isn't queued when nothing will deliver it: a form waiting for confirmation, notifications off, or a held message", async () => {
    mockFetch();
    const off = await createForm({ settings: { notifyMode: "off" } });
    const active = await createForm();
    const endpoint = `queue-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
    const sent = [
      await postJson(endpoint, { message: "hi" }),
      await postJson(off.id, { message: "hi" }),
      await postJson(active.id, { password: "hunter2" }),
    ];
    for (const res of sent) {
      const { id } = await res.json<{ id: string }>();
      expect(await getSubmission(id)).toMatchObject({ retryAt: null, deliveries: [] });
    }
  });

  it("comes off the queue when the AI check bins it", async () => {
    mockFetch();
    const form = await activeForm();
    const id = await queued(form.id, { retryAt: Date.now() + DELIVERY_LEASE_MS });
    const { aiEnv } = withAi(97);
    await dispatchStored(aiEnv, { ...form, status: "active" }, id, null);
    expect(await getSubmission(id)).toMatchObject({ status: "spam", retryAt: null });
  });

  it("released from a captcha is queued in the same write", async () => {
    const { release, reached } = stuckFirstDelivery();
    const form = await createForm();
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const res = await postForm(form.id, { message: "Check https://a.example https://b.example https://c.example" }, { origin: "https://mysite.dev" });
    const id = new URL(res.headers.get("location")!).pathname.split("/")[2]!;
    expect((await getSubmission(id))?.retryAt).toBeNull();

    const passed = await SELF.fetch(`https://sendm8.test/c/${id}`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "203.0.113.7" },
      body: new URLSearchParams({ "cf-turnstile-response": "tok_ok" }),
    });
    expect(passed.status).toBe(303);
    await reached();
    const row = (await getSubmission(id))!;
    expect(row.status).toBe("ok");
    expect(row.retryAt).toBeGreaterThan(Date.now());
    expect(row.retryAt).toBeLessThanOrEqual(Date.now() + DELIVERY_LEASE_MS);
    release();
  });
});

describe("delivering several at once", () => {
  it("delivers what fits, and makes the rest due for the cron's next run", async () => {
    mockFetch();
    const form = await activeForm();
    const ids = [await queued(form.id, { retryAt: null }), await queued(form.id, { retryAt: null }), await queued(form.id, { retryAt: null })];
    const now = Date.now();
    // Room for one delivery.
    expect(await deliverMany(env, ids, { alreadyUsed: 50 - 5 - 1 - 12, now })).toBe(1);
    expect(await getSubmission(ids[0]!)).toMatchObject({ retryAt: null, deliveries: [expect.objectContaining({ status: "sent" })] });
    for (const id of ids.slice(1)) expect(await getSubmission(id)).toMatchObject({ retryAt: now, deliveries: [] });
  });
});
