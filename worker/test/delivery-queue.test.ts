import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Delivery, SubmissionMeta } from "@sendm8/shared";
import { retryDueDeliveries } from "../src/cron";
import { channels, submissions } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { NEW_FORM_GRACE_MS } from "../src/pipeline/ai-spam";
import { addChannel, createForm, db, DISCORD_URL, getSubmission, mockFetch } from "./helpers";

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

async function queued(formId: string, opts: { retryAt?: number; meta?: Partial<SubmissionMeta>; deliveries?: Delivery[] } = {}) {
  const id = newId();
  await db()
    .insert(submissions)
    .values({ id, formId, data: { message: "Guaranteed page one rankings" }, meta: meta(opts.meta), status: "ok", deliveries: opts.deliveries ?? [], retryAt: opts.retryAt ?? Date.now() - 1, createdAt: Date.now() - 60_000 });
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
