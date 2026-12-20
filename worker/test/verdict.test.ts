import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SubmissionStatus } from "@sendm8/shared";
import { emailAddresses, submissions, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { readVerdictToken, VERDICT_LINK_TTL_DAYS, verdictUrl } from "../src/lib/verdict-link";
import { addAddress, addEmailChannel, createForm, createUser, db, getSubmission, mockFetch, postJson, waitFor } from "./helpers";

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: ["ai:pitch"] };

/** A form that emails a verified address, with one stored message in the given state. */
async function setup({ status = "ok", account = true, delivered }: { status?: SubmissionStatus; account?: boolean; delivered?: boolean } = {}) {
  let form, address;
  if (account) {
    const owner = await createUser();
    form = await createForm({ userId: owner.id, name: "Quotes" });
    address = await addAddress(owner.id, `${owner.id}@inbox.test`);
  } else {
    const email = `verdict-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
    form = await createForm({ userId: null, ownerEmail: email, status: "active", name: "Quotes" });
    address = { id: newId(), userId: null, email, verifiedAt: Date.now(), createdAt: Date.now() };
    await db().insert(emailAddresses).values(address);
  }
  const channel = await addEmailChannel(form.id, address.id, address.email);
  const id = newId();
  const deliveries = (delivered ?? status === "ok") ? [{ channelId: channel.id, status: "sent" as const, attempts: 1, at: Date.now() }] : [];
  await db()
    .insert(submissions)
    .values({ id, formId: form.id, data: { name: "Ana", message: "Can you quote for 40 chairs?" }, meta, status, spamScore: 0.9, deliveries, createdAt: Date.now() });
  return { form, address, channel, id };
}

const press = (url: string) => SELF.fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "" });

/** The URL the page's button posts to. */
function buttonTarget(html: string): string {
  const action = html.match(/<form method="POST" action="([^"]+)"/)?.[1];
  if (!action) throw new Error("no button on the page");
  return `https://sendm8.test${action}`;
}

describe("verdict links", () => {
  it("are signed for one action on one message, and expire", async () => {
    const id = newId();
    const url = await verdictUrl(env, "spam", id);
    const token = url.split("/verdict/")[1]!;
    expect(await readVerdictToken(env, token)).toEqual({ action: "spam", submissionId: id });

    const [, , expiry, signature] = token.split(".");
    expect(await readVerdictToken(env, `not_spam.${id}.${expiry}.${signature}`)).toBeNull();
    expect(await readVerdictToken(env, `spam.${newId()}.${expiry}.${signature}`)).toBeNull();
    expect(await readVerdictToken(env, `spam.${id}.${(parseInt(expiry!, 36) + 86_400_000).toString(36)}.${signature}`)).toBeNull();
    expect(await readVerdictToken(env, `${token}.extra`)).toBeNull();
    expect(await readVerdictToken(env, token, Date.now() + VERDICT_LINK_TTL_DAYS * 86_400_000 + 1)).toBe("expired");
  });

  it("only show a button when opened, so a link scanner moves nothing", async () => {
    mockFetch();
    const { id } = await setup();
    const page = await SELF.fetch(await verdictUrl(env, "spam", id));
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain("Mark this message as spam?");
    expect(html).toContain("<strong>Quotes</strong>");
    expect(html).toContain("name: Ana · message: Can you quote for 40 chairs?");
    expect((await getSubmission(id))?.status).toBe("ok");
  });

  it("mark a delivered message as spam the way the dashboard does, without sending it again, and undo it", async () => {
    const http = mockFetch();
    const { id } = await setup();
    const res = await press(await verdictUrl(env, "spam", id));
    const html = await res.text();
    expect(html).toContain("Marked as spam.");
    expect(await getSubmission(id)).toMatchObject({ status: "spam", meta: expect.objectContaining({ ownerVerdict: "spam" }), retryAt: null });

    // Undo, from the page it landed on: back in the inbox, and not delivered a second time.
    const undone = await (await press(buttonTarget(html))).text();
    expect(undone).toContain("Moved to your inbox.");
    expect(undone).not.toContain("being delivered");
    expect(await getSubmission(id)).toMatchObject({ status: "ok", meta: expect.objectContaining({ ownerVerdict: "not_spam" }), retryAt: null });
    expect(http.emails()).toHaveLength(0);
  });

  it("rescue a message from spam with no account and no session: it's delivered, and the verdict recorded", async () => {
    const http = mockFetch();
    const { id, address } = await setup({ status: "spam", account: false });
    const res = await press(await verdictUrl(env, "not_spam", id));
    expect(await res.text()).toContain("being delivered to you now");

    const row = await waitFor(async () => {
      const r = await getSubmission(id);
      return r?.deliveries.length ? r : undefined;
    });
    expect(row).toMatchObject({ status: "ok", meta: expect.objectContaining({ ownerVerdict: "not_spam" }), retryAt: null });
    expect(http.emails().map((e) => e.to[0])).toEqual([address.email]);
  });

  it("don't redo what's done: pressing again, or opening it after, shows the result and its undo", async () => {
    mockFetch();
    const { id } = await setup({ status: "spam", delivered: true });
    const url = await verdictUrl(env, "not_spam", id);
    await press(url);
    const again = await (await press(url)).text();
    expect(again).toContain("Moved to your inbox.");
    expect(again).not.toContain("being delivered");
    expect(await (await SELF.fetch(url)).text()).toContain("Undo");
  });

  it("can't release a message held for review", async () => {
    mockFetch();
    const { id } = await setup({ status: "held", delivered: false });
    const res = await press(await verdictUrl(env, "not_spam", id));
    expect(await res.text()).toContain("be moved from here");
    expect((await getSubmission(id))?.status).toBe("held");
  });

  it("refuse an expired or altered link, and one for a deleted message", async () => {
    mockFetch();
    const { id } = await setup();
    const expired = await verdictUrl(env, "spam", id, Date.now() - VERDICT_LINK_TTL_DAYS * 86_400_000 - 1);
    const res = await press(expired);
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("/app/sign-in");

    const forged = (await verdictUrl(env, "spam", id)).replace(/.$/, (c) => (c === "0" ? "1" : "0"));
    expect((await press(forged)).status).toBe(400);
    expect((await getSubmission(id))?.status).toBe("ok");

    await db().delete(submissions).where(eq(submissions.id, id));
    expect((await press(await verdictUrl(env, "spam", id))).status).toBe(400);
  });
});

describe("notification emails", () => {
  it("end with a Mark as spam link for that message, which marks it", async () => {
    const http = mockFetch();
    const owner = await createUser();
    const form = await createForm({ userId: owner.id });
    const address = await addAddress(owner.id, `${owner.id}@inbox.test`);
    await addEmailChannel(form.id, address.id, address.email);
    const { id } = await (await postJson(form.id, { message: "Cheap followers, 50% off" })).json<{ id: string }>();
    const email = await waitFor(async () => http.emails()[0]);

    const link = email.text.match(/Mark as spam: (\S+)/)?.[1];
    expect(await readVerdictToken(env, link.split("/verdict/")[1])).toEqual({ action: "spam", submissionId: id });
    expect(email.html).toContain(">Mark as spam</a>");
    await press(link);
    expect((await getSubmission(id))?.status).toBe("spam");
  });
});
