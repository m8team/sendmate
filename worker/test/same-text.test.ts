import { createExecutionContext, env, SELF, waitOnExecutionContext } from "cloudflare:test";
import { and, eq, like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forms, usageDaily, user } from "../src/db/schema";
import worker from "../src/index";
import { newFormId } from "../src/lib/ids";
import { alertSubmissionHeld } from "../src/ops/events";
import { SAME_TEXT, sameTextKey, sameTextOpeners } from "../src/pipeline/same-text";
import { api, createForm, createUser, db, getSubmission, listSubmissions, mockFetch, postJson, randomIp, signIn, waitFor } from "./helpers";

const keyOf = (message: string, special: Record<string, string> = {}) => sameTextKey({ fields: { message }, special });
const says = (message: string) => ({ fields: { message }, special: {} });
/** Each on a domain of its own, as someone different. */
const stranger = () => `sam@${newFormId().toLowerCase()}.dev`;
const formOf = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
const statusOf = async (email: string) => (await listSubmissions((await formOf(email))!.id))[0]?.status;
const rows = () => db().select().from(usageDaily).where(eq(usageDaily.scope, "same_text")).all();

beforeEach(async () => {
  await db().delete(usageDaily);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("what counts as the same text", () => {
  it("ignores case, spacing, punctuation, accents, invisible characters and the numbers", () => {
    const same = keyOf("Kode OTP 654321");
    expect(same).toBe("kode otp 0");
    for (const text of ["  kode   otp: 11 22 33!", "Kóde OTP\n9", "Ko\u200bde O\u00adTP 654321", "Kode OTP ６５４３２１"]) expect(keyOf(text)).toBe(same);
  });

  it("leaves out email addresses and field names, and reads the subject", () => {
    expect(keyOf("Hello kim@shop.dev, welcome")).toBe(keyOf("Hello lee+x@other.example, welcome"));
    expect(sameTextKey({ fields: { nombre: "Ana", nota: ["uno", "dos"] }, special: {} })).toBe(sameTextKey({ fields: { a: "Ana", b: "uno", c: "dos" }, special: {} }));
    expect(keyOf("Hi", { _subject: "Invoice" })).not.toBe(keyOf("Hi"));
  });

  it("tells different words apart, in any alphabet, and has nothing to say about an empty message", () => {
    expect(keyOf("Test from the bakery site")).not.toBe(keyOf("Test from the florist site"));
    expect(keyOf("測試表單")).not.toBe(keyOf("測試通知"));
    expect(keyOf("Тест формы")).not.toBeNull();
    expect(keyOf(" … kim@shop.dev")).toBeNull();
  });

  it("stays quick on a long message built to slow it down", () => {
    const started = Date.now();
    for (const text of ["a".repeat(100_000), "1 ".repeat(50_000), "1.".repeat(50_000), "a@".repeat(50_000)]) keyOf(text);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe("counting forms opened with the same text", () => {
  const now = Date.UTC(2026, 11, 26, 23, 58);
  const minute = 60_000;
  const open = (text: string, email = stranger(), at = now, network: string | null = newFormId()) => sameTextOpeners(env, says(text), email, network, at);

  it("names the third within ten minutes, over midnight too, and stops once the others are older", async () => {
    expect(await open("One text")).toBeNull();
    expect(await open("One text", stranger(), now + 4 * minute)).toBeNull();
    const held = await open("One text", stranger(), now + 9 * minute);
    expect(held).toMatch(/^[0-9a-f]{32}$/);
    // Held ones count, so it carries on for as long as the text keeps coming.
    expect(await open("One text", stranger(), now + 13 * minute)).toBe(held);
    expect(await open("One text", stranger(), now + 40 * minute)).toBeNull();
  });

  it("counts one inbox's aliases once, and one company's addresses opened from one network", async () => {
    for (const email of ["kim.lee@gmail.com", "kimlee+a@gmail.com", "k.imlee+b@gmail.com"]) expect(await open("Aliases", email)).toBeNull();
    for (const name of ["info", "sales", "support"]) expect(await open("Own site", `${name}@bakery.dev`, now, "office")).toBeNull();
  });

  it("counts one company's addresses apart when each comes from its own network, and a mail provider's always", async () => {
    const third = async (text: string, at: (name: string) => Promise<string | null>) => {
      for (const name of [`a${text}`, `b${text}`]) expect(await at(name)).toBeNull();
      expect(await at(`c${text}`)).not.toBeNull();
    };
    await third("staff", (name) => open("Staff notice", `${name}@bank.dev`));
    await third("public", (name) => open("Public notice", `${name}@gmail.com`, now, "one"));
  });

  it("gives each of several at once its own place", async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => open("All together")));
    expect(results.filter((held) => held === null)).toHaveLength(2);
  });

  it("stores hashes, never the text or the address, and is off at 0", async () => {
    await open("Private words", "kim@private-owner.dev");
    const stored = await rows();
    expect(stored).toHaveLength(1);
    expect(stored[0]!.scopeId).toMatch(/^[0-9a-f]{32}:[0-9a-f]{32}$/);
    const off = { ...env, LIMITS_JSON: JSON.stringify({ sameTextForms: 0 }) } as Env;
    for (let i = 0; i < 4; i++) expect(await sameTextOpeners(off, says("Private words"), stranger(), null, now)).toBeNull();
    expect(await rows()).toHaveLength(1);
  });
});

describe("one text opening a form for one address after another", () => {
  const TEXT = "Kode OTP 654321";
  const openThree = async (body: (i: number) => Record<string, unknown> = () => ({ message: TEXT })) => {
    const emails = [stranger(), stranger(), stranger()];
    for (const [i, email] of emails.entries()) expect((await postJson(email, body(i))).status).toBe(200);
    return emails;
  };
  const mailedTo = (http: ReturnType<typeof mockFetch>, email: string) => http.emails().filter((e) => JSON.stringify(e.to).includes(email));

  it("holds the third and emails only the first two", async () => {
    const http = mockFetch();
    const emails = await openThree((i) => ({ message: `Kode OTP ${100000 + i}` }));
    for (const email of emails.slice(0, 2)) {
      expect(await statusOf(email)).toBe("ok");
      await waitFor(async () => mailedTo(http, email).length > 0);
    }
    const [row] = await listSubmissions((await formOf(emails[2]!))!.id);
    expect(row).toMatchObject({ status: "held", retryAt: null });
    expect(row?.meta.spamReasons).toContain(SAME_TEXT);
    await new Promise((r) => setTimeout(r, 100));
    expect(mailedTo(http, emails[2]!)).toHaveLength(0);
  });

  it("answers the held one as a stored message, without promising a confirmation", async () => {
    mockFetch();
    await postJson(stranger(), { message: TEXT });
    expect(await (await postJson(stranger(), { message: TEXT })).json()).toMatchObject({ ok: true, pending: "confirmation" });
    const answer = await (await postJson(stranger(), { message: TEXT })).json<Record<string, unknown>>();
    expect(answer).toMatchObject({ ok: true, id: expect.any(String) });
    expect(answer).not.toHaveProperty("pending");
    expect(answer).not.toHaveProperty("status_url");
  });

  it("leaves different texts alone", async () => {
    mockFetch();
    const emails = await openThree((i) => ({ message: `Setup test for the ${["bakery", "florist", "garage"][i]} site` }));
    for (const email of emails) expect(await statusOf(email)).toBe("ok");
  });

  it("leaves forms that already exist alone, and doesn't count them", async () => {
    mockFetch();
    const mine = await createForm({ userId: (await signIn()).userId });
    const live = await createForm({ userId: null, ownerEmail: stranger() });
    for (const form of [mine, live, mine, live]) await postJson(form.id, { message: TEXT });
    expect(await rows()).toHaveLength(0);
    await openThree();
    for (const form of [mine, live]) {
      const { id } = await (await postJson(form.id, { message: TEXT })).json<{ id: string }>();
      expect((await getSubmission(id))?.status).toBe("ok");
    }
  });

  it("records nothing for a test post", async () => {
    mockFetch();
    await openThree(() => ({ message: TEXT, _test: "1" }));
    expect(await rows()).toHaveLength(0);
    const email = stranger();
    await postJson(email, { message: TEXT });
    expect(await statusOf(email)).toBe("ok");
  });

  it("goes through once an admin lets it: the owner is asked to confirm, then gets it", async () => {
    const http = mockFetch();
    const email = (await openThree())[2]!;
    const boss = (await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get()) ?? (await createUser({ email: "boss@sendm8.test" }));
    const { headers } = await signIn(boss.id);
    expect((await api(`/admin/forms/${(await formOf(email))!.id}/restore`, { method: "POST", headers })).status).toBe(200);

    const confirm = (await waitFor(async () => mailedTo(http, email)[0])) as { text: string };
    const token = /\/confirm\/([\w-]+)/.exec(confirm.text)![1]!;
    const answered = await SELF.fetch(`https://sendm8.test/confirm/${token}`, { method: "POST", body: new URLSearchParams({ action: "confirm" }) });
    expect(answered.status).toBe(200);
    await waitFor(async () => mailedTo(http, email).find((e) => (e as { text: string }).text.includes(TEXT)));
  });

  it("is queued for delivery when its owner confirmed before it was let through", async () => {
    mockFetch();
    const email = (await openThree())[2]!;
    const form = (await formOf(email))!;
    await db().update(forms).set({ status: "active" }).where(eq(forms.id, form.id));
    const boss = (await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get()) ?? (await createUser({ email: "boss@sendm8.test" }));
    await api(`/admin/forms/${form.id}/restore`, { method: "POST", headers: (await signIn(boss.id)).headers });
    expect((await listSubmissions(form.id))[0]).toMatchObject({ status: "ok", retryAt: expect.any(Number) });
  });

  it("lets the message through when the count fails", async () => {
    mockFetch();
    await postJson(stranger(), { message: TEXT });
    await postJson(stranger(), { message: TEXT });
    let failed = 0;
    const DB = new Proxy(env.DB, {
      get(target, prop) {
        if (prop === "prepare") {
          return (query: string) => {
            if (query.includes("count(DISTINCT scope_id) AS owners")) {
              failed++;
              throw new Error("D1_ERROR: no count today");
            }
            return target.prepare(query);
          };
        }
        const value = Reflect.get(target, prop);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const email = stranger();
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      new Request(`https://sendm8.test/f/${email}`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), "user-agent": "node" },
        body: JSON.stringify({ message: TEXT }),
      }),
      { ...env, DB } as Env,
      ctx,
    );
    expect(response.status).toBe(200);
    await waitOnExecutionContext(ctx);
    expect(failed).toBe(1);
    expect(await statusOf(email)).toBe("ok");
  });
});

describe("the alert", () => {
  it("is one an hour for a text, however many forms it opens", async () => {
    const http = mockFetch();
    const alertEnv = { ...env, ALERT_WEBHOOK_URL: "https://alerts.example.com/hook" } as Env;
    for (let i = 0; i < 3; i++) alertSubmissionHeld(alertEnv, await createForm(), ["no_browser", SAME_TEXT], "a".repeat(32));
    alertSubmissionHeld(alertEnv, await createForm(), [SAME_TEXT], "b".repeat(32));
    await waitFor(async () => http.to("alerts.example.com").length >= 2);
    await new Promise((r) => setTimeout(r, 100));
    const sent = http.to("alerts.example.com").map((r) => JSON.stringify(r.body));
    expect(sent).toHaveLength(2);
    expect(sent[0]).toContain("opened with this text within minutes");
    const once = await db().select().from(usageDaily).where(and(eq(usageDaily.scope, "ops_alert_once"), like(usageDaily.scopeId, "submission_held:same_text:%"))).all();
    expect(once).toHaveLength(2);
  });
});
