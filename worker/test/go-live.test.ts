import type { FormDto } from "@sendm8/shared";
import { messagesFor } from "@sendm8/shared/i18n";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forms, submissions, usageDaily } from "../src/db/schema";
import { escapeHtml } from "../src/lib/http";
import { newId } from "../src/lib/ids";
import { liveSite } from "../src/pipeline/live-site";
import { api, createForm, db, mockFetch, postJson, randomIp, signIn, waitFor } from "./helpers";

/** Getting a confirmed form onto a website: the link on the confirmed page, and `liveSite` for the dashboard. */

const ORIGIN = "https://sendm8.test";
const QUESTION = messagesFor("en").page.goLive.question;
let counter = 0;
const unique = () => `owner${Date.now()}${counter++}@go-live.dev`;

async function confirmLink(http: ReturnType<typeof mockFetch>, email: string) {
  const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email && /\/confirm\//.test(e.text)));
  return sent.text.match(/\/confirm\/([\w-]+)/)![1]!;
}

async function confirmedPage(token: string, lang?: string) {
  const res = await SELF.fetch(`${ORIGIN}/confirm/${token}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: ORIGIN },
    body: new URLSearchParams({ action: "confirm", ...(lang && { lang }) }),
  });
  expect(res.status).toBe(200);
  return res.text();
}

/** Confirms a new form whose first message had this Referer. */
async function confirmedAfter(referer: string | null, lang?: string) {
  const http = mockFetch();
  const email = unique();
  expect((await postJson(email, { message: "Hello" }, referer ? { referer } : {})).status).toBeLessThan(300);
  const html = await confirmedPage(await confirmLink(http, email), lang);
  await waitFor(async () => http.emails().some((e) => e.to[0] === email && !/\/confirm\//.test(e.text)));
  return { html, email };
}

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the confirmed page's go-live link", () => {
  it("is one line at the end, linking to the guides, when no website has sent anything", async () => {
    const { html, email } = await confirmedAfter(null);
    expect(html).toContain(`${escapeHtml(QUESTION)} <a href="${env.APP_URL}/guides/">`);
    expect(html).not.toContain(`/f/${email}`);
    // The dashboard button first, then the optional question, then this.
    const order = ['action="/confirm/sign-in"', 'action="/confirm/heard-from"', "/guides/"].map((part) => html.indexOf(part));
    expect(order[0]).toBeGreaterThan(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // Still no scripts, still one red button.
    expect(html).not.toContain("<script");
    expect(html.match(/class="btn btn-primary"/g)).toHaveLength(1);
  });

  it("counts a test from someone's own computer as no website", async () => {
    expect((await confirmedAfter("http://localhost:3000/contact")).html).toContain(escapeHtml(QUESTION));
    expect((await confirmedAfter("http://192.168.1.20:5173/")).html).toContain(escapeHtml(QUESTION));
  });

  it("is left out once a real website has sent a message", async () => {
    const { html } = await confirmedAfter("https://bakery-go-live.com/contact");
    expect(html).not.toContain(escapeHtml(QUESTION));
    expect(html).not.toContain("/guides/");
  });

  it("is in the page's language", async () => {
    const { html } = await confirmedAfter(null, "ar");
    expect(html).toContain(escapeHtml(messagesFor("ar").page.goLive.question));
  });

  it("is never shown for a list", async () => {
    const http = mockFetch();
    const email = unique();
    await SELF.fetch(`${ORIGIN}/l/${email}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp() },
      body: JSON.stringify({ email: unique() }),
    });
    expect(await confirmedPage(await confirmLink(http, email))).not.toContain(escapeHtml(QUESTION));
  });
});

describe("liveSite", () => {
  const add = (formId: string, referrer: string | null, status: "ok" | "spam" = "ok") =>
    db()
      .insert(submissions)
      .values({ id: newId(), formId, data: { message: "Hi" }, status, spamScore: 0, meta: { referrer, special: {}, spamReasons: [] } as never, createdAt: Date.now() });

  it("finds a public website and ignores local, reserved, spam and sendm8's own addresses", async () => {
    const form = await createForm();
    expect(await liveSite(env, [])).toBeNull();
    expect(await liveSite(env, [form.id])).toBeNull();
    for (const referrer of [null, "http://localhost:4321/", "http://127.0.0.1/", "http://10.0.0.4/", "https://example.com/", `${ORIGIN}/app`]) await add(form.id, referrer);
    await add(form.id, "https://spammed-go-live.com/", "spam");
    expect(await liveSite(env, [form.id])).toBeNull();
    // A page whose address names localhost is still a website.
    await add(form.id, "https://bakery-go-live.com/blog?from=localhost,http");
    expect(await liveSite(env, [form.id])).toBe("bakery-go-live.com");
  });

  it("is on a form's own reply, not the list of forms or a sign-up list", async () => {
    const session = await signIn();
    const form = await createForm({ userId: session.userId });
    const list = await createForm({ userId: session.userId, kind: "list" });
    const get = async (id: string) => (await api<{ data: FormDto }>(`/forms/${id}`, { headers: session.headers })).body.data;
    expect((await get(form.id)).liveSite).toBeNull();
    await add(form.id, "https://bakery-go-live.com/");
    expect((await get(form.id)).liveSite).toBe("bakery-go-live.com");
    expect(await get(list.id)).not.toHaveProperty("liveSite");
    const all = await api<{ data: FormDto[] }>("/forms", { headers: session.headers });
    expect(all.body.data.every((f) => !("liveSite" in f))).toBe(true);
  });
});
