import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { eq } from "drizzle-orm";
import { forms, submissions, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { dayKey } from "../src/lib/time";
import { AI_SPAM_MODEL, NEW_FORM_GRACE_MS, aiMayNotBinAlone, aiSpamScore, arrivedOnNewForm, looksStructured, modelInput, mostlyNonLatin, ownerIsTesting, parseScore, submissionText } from "../src/pipeline/ai-spam";
import { deliverBacklog, dispatchStored } from "../src/pipeline/zero-signup";
import { addChannel, createForm as createNewForm, createUser, db, DISCORD_URL, getSubmission, listSubmissions, mockFetch, postJson } from "./helpers";

/** A form past its first day, when the model may bin on its own. The first-day tests use createNewForm. */
const createForm = (overrides: Parameters<typeof createNewForm>[0] = {}) => createNewForm({ createdAt: Date.now() - 3 * NEW_FORM_GRACE_MS, ...overrides });

afterEach(() => {
  vi.restoreAllMocks();
});

const withAi = (reply: unknown) => {
  const run = vi.fn(async () => reply);
  return { env: { ...env, AI: { run } as unknown as Ai } as Env, run };
};

describe("parsing model output", () => {
  it.each([
    [{ response: "92" }, 92],
    // Workers AI returns the number itself for some models, and OpenAI-style choices for others.
    [{ response: 83 }, 83],
    [{ choices: [{ message: { content: "7" } }] }, 7],
    [{ choices: [{ message: { content: 0 } }] }, 0],
    [{ response: 101 }, null],
    [{ response: 12.5 }, null],
    [{ response: "Spam probability: 7" }, 7],
    ["100", 100],
    [{ response: "definitely spam" }, null],
    [{ response: "250" }, null],
    [{}, null],
    [null, null],
  ])("%o → %s", (output, expected) => {
    expect(parseScore(output)).toBe(expected);
  });

  it("flattens and truncates submission data", () => {
    expect(submissionText({ name: "Ada", tags: ["a", "b"] })).toBe("name: Ada\ntags: a, b");
    expect(submissionText({ essay: "x".repeat(5000) }).length).toBe(2000);
  });

  it("tells the model which site the form is on, when the browser said", () => {
    const data = { message: "Dudu added a film to your list: https://films.example.app" };
    expect(modelInput({ data, meta: { referrer: "https://Films.Example.app/list?id=4" } })).toBe(`Form is on: films.example.app\n\nmessage: ${data.message}`);
    expect(modelInput({ data, meta: { referrer: null } })).toBe(`message: ${data.message}`);
    expect(modelInput({ data, meta: { referrer: "javascript:alert(1)" } })).toBe(`message: ${data.message}`);
    expect(modelInput({ data })).toBe(`message: ${data.message}`);
  });
});

describe("AI spam scoring", () => {
  it("scores with a capped daily budget and never throws", async () => {
    const { env: aiEnv, run } = withAi({ response: "12" });
    expect(await aiSpamScore(aiEnv, { data: { message: "Hi, can I book a table?" } })).toBe(12);
    expect(run).toHaveBeenCalledWith(AI_SPAM_MODEL, expect.objectContaining({ max_tokens: 4, temperature: 0 }));

    // No AI binding (wrangler.jsonc binds one, so remove it for this case).
    expect(await aiSpamScore({ ...env, AI: undefined } as Env, { data: {} })).toBeNull();

    const failing = { ...env, AI: { run: vi.fn(async () => Promise.reject(new Error("model down"))) } } as unknown as Env;
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await aiSpamScore(failing, { data: { a: "b" } })).toBeNull();

    const tomorrow = Date.now() + 86_400_000 * 3;
    await db().insert(usageDaily).values({ scope: "ai_spam_check", scopeId: "all", day: dayKey(tomorrow), emails: getLimits(env).aiSpamChecksPerDay });
    expect(await aiSpamScore(aiEnv, { data: { a: "b" } }, tomorrow)).toBeNull();
  });

  it("sends the model the site line along with the fields", async () => {
    const { env: aiEnv, run } = withAi({ response: "3" });
    await aiSpamScore(aiEnv, { data: { message: "hello" }, meta: { referrer: "https://shop.example/contact" } });
    expect(run).toHaveBeenCalledWith(
      AI_SPAM_MODEL,
      expect.objectContaining({ messages: [expect.objectContaining({ role: "system" }), { role: "user", content: "Form is on: shop.example\n\nmessage: hello" }] }),
    );
  });

  it("moves confident spam to the spam folder before any delivery", async () => {
    const http = mockFetch();
    const owner = await createUser();
    // Notifications off while storing, so only the explicit dispatch below (with a fake AI) runs.
    const form = await createForm({ userId: owner.id, settings: { notifyMode: "off" } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const res = await postJson(form.id, { message: "Guaranteed page one rankings, reply now" });
    const { id } = await res.json<{ id: string }>();

    const { env: aiEnv } = withAi({ response: "97" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true } }, id, null);

    const row = await getSubmission(id);
    expect(row?.status).toBe("spam");
    expect(row?.spamScore).toBe(0.97);
    expect(row?.meta.spamReasons).toContain("ai:97");
    expect(http.to("discord.com")).toHaveLength(0);
  });

  it("only flags in a form's first day, when the messages are the owner trying it out", async () => {
    const http = mockFetch();
    const day = 24 * 60 * 60 * 1000;
    const made = Date.now() - 10 * day;
    const form = await createNewForm({ userId: null, ownerEmail: `new-${crypto.randomUUID().slice(0, 8)}@example.com`, status: "active", settings: { aiSpamScoring: true }, createdAt: made });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const firstHour = newId();
    const lastMinute = newId();
    const nextDay = newId();
    // Waiting since the form was made and checked only now, on confirmation: it's when each arrived that counts.
    await db().insert(submissions).values([
      { id: firstHour, formId: form.id, data: { message: "ping sendm8" }, meta, status: "ok", createdAt: made + 60_000 },
      { id: lastMinute, formId: form.id, data: { message: "TEST please ignore" }, meta, status: "ok", createdAt: made + day - 1 },
      { id: nextDay, formId: form.id, data: { message: "Guaranteed page one rankings" }, meta, status: "ok", createdAt: made + day },
    ]);

    const run = vi.fn(async () => ({ response: 100 }));
    await deliverBacklog({ ...env, AI: { run } as unknown as Ai } as Env, [form.id]);

    expect(run).toHaveBeenCalledTimes(3);
    // Delivered, with the score kept so the inbox still shows it as suspicious.
    expect(await getSubmission(firstHour)).toMatchObject({ status: "ok", spamScore: 1 });
    expect((await getSubmission(firstHour))?.meta.spamReasons).toEqual(["ai:100"]);
    expect(await getSubmission(lastMinute)).toMatchObject({ status: "ok", spamScore: 1 });
    expect(await getSubmission(nextDay)).toMatchObject({ status: "spam", spamScore: 1 });
    expect(http.to("discord.com")).toHaveLength(2);
  });

  it("still goes by the owner's verdict on a sender in a form's first day", async () => {
    mockFetch();
    const form = await createNewForm({ settings: { notifyMode: "off" } });
    const settings = { aiSpamScoring: true, notifyMode: "off" as const };
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const binned = newId();
    const again = newId();
    const stranger = newId();
    await db().insert(submissions).values([
      { id: binned, formId: form.id, data: { email: "pest@example.org", message: "Buy followers" }, meta: { ...meta, ownerVerdict: "spam" as const }, status: "spam", createdAt: Date.now() },
      { id: again, formId: form.id, data: { email: "pest@example.org", message: "Buy more followers" }, meta, status: "ok", createdAt: Date.now() },
      { id: stranger, formId: form.id, data: { email: "new@example.org", message: "Buy followers" }, meta, status: "ok", createdAt: Date.now() },
    ]);

    await dispatchStored(withAi({ response: "95" }).env, { ...form, status: "active", settings }, again, null);
    await dispatchStored(withAi({ response: "95" }).env, { ...form, status: "active", settings }, stranger, null);

    expect((await getSubmission(again))?.status).toBe("spam");
    expect((await getSubmission(stranger))?.status).toBe("ok");
  });

  it("counts the first day from when the form was made to when the message arrived", () => {
    const form = { createdAt: 1_000_000 };
    expect(arrivedOnNewForm({ createdAt: 1_000_000 }, form)).toBe(true);
    expect(arrivedOnNewForm({ createdAt: 1_000_000 + NEW_FORM_GRACE_MS - 1 }, form)).toBe(true);
    expect(arrivedOnNewForm({ createdAt: 1_000_000 + NEW_FORM_GRACE_MS }, form)).toBe(false);
    // Without the form there's nothing to count from, so the model's score stands.
    expect(arrivedOnNewForm({ createdAt: 1_000_000 }, null)).toBe(false);
  });

  it("delivers a borderline score instead of binning it", async () => {
    mockFetch();
    const owner = await createUser();
    const form = await createForm({ userId: owner.id, settings: { notifyMode: "off" } });
    // The real message this guards: "i need to collaborate with you for a projet" scored 80 and was binned.
    const res = await postJson(form.id, { message: "hello, i need to collaborate with you for a projet. i think you're qualified for this job" });
    const { id } = await res.json<{ id: string }>();

    const { env: aiEnv } = withAi({ response: "80" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true } }, id, null);

    const row = await getSubmission(id);
    expect(row).toMatchObject({ status: "ok", spamScore: 0.8 });
    expect(row?.meta.spamReasons).toContain("ai:80");
  });

  it("checks what arrived while an email endpoint waited for confirmation, before delivering it", async () => {
    const http = mockFetch();
    const form = await createForm({ userId: null, ownerEmail: `backlog-${crypto.randomUUID().slice(0, 8)}@example.com`, status: "active", settings: { aiSpamScoring: true } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const realId = newId();
    const spamId = newId();
    await db().insert(submissions).values([
      { id: realId, formId: form.id, data: { message: "Can you quote for a site?" }, meta, status: "ok", createdAt: Date.now() },
      { id: spamId, formId: form.id, data: { message: "casino bonus, click now" }, meta, status: "ok", createdAt: Date.now() },
    ]);

    const run = vi.fn(async (_model: string, input: { messages: { content: string }[] }) => ({ response: input.messages[1]!.content.includes("casino") ? 97 : 4 }));
    await deliverBacklog({ ...env, AI: { run } as unknown as Ai } as Env, [form.id]);

    expect(run).toHaveBeenCalledTimes(2);
    expect(await getSubmission(spamId)).toMatchObject({ status: "spam", spamScore: 0.97 });
    expect(await getSubmission(realId)).toMatchObject({ status: "ok", spamScore: 0.04 });
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("lets the owner's own clean test messages through without asking the model", async () => {
    const http = mockFetch();
    const owner = `tester-${crypto.randomUUID().slice(0, 8)}+folio@example.com`;
    const form = await createForm({ userId: null, ownerEmail: owner, status: "active", settings: { aiSpamScoring: true } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const testId = newId();
    const linkId = newId();
    const strangerId = newId();
    await db().insert(submissions).values([
      // Signed with the base address of the owner's +tag: still them.
      { id: testId, formId: form.id, data: { email: owner.replace("+folio", ""), message: "Message technique pour ouvrir la reception." }, meta, status: "ok", createdAt: Date.now() },
      // The endpoint address is public, so a red flag still goes to the model.
      { id: linkId, formId: form.id, data: { email: owner, message: "seo deal" }, meta: { ...meta, spamReasons: ["links"] }, spamScore: 0.4, status: "ok", createdAt: Date.now() },
      { id: strangerId, formId: form.id, data: { email: "someone@example.org", message: "Message technique." }, meta, status: "ok", createdAt: Date.now() },
    ]);

    const run = vi.fn(async () => ({ response: 95 }));
    await deliverBacklog({ ...env, AI: { run } as unknown as Ai } as Env, [form.id]);

    expect(run).toHaveBeenCalledTimes(2);
    expect(await getSubmission(testId)).toMatchObject({ status: "ok", spamScore: 0 });
    expect(await getSubmission(linkId)).toMatchObject({ status: "spam" });
    expect(await getSubmission(strangerId)).toMatchObject({ status: "spam" });
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("keeps the model's score on non-Latin messages but doesn't let it bin them alone", async () => {
    const http = mockFetch();
    const form = await createForm({ userId: null, ownerEmail: `fa-${crypto.randomUUID().slice(0, 8)}@example.com`, status: "active", settings: { aiSpamScoring: true } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const persianId = newId();
    const englishId = newId();
    const botId = newId();
    await db().insert(submissions).values([
      // Shaped like the form-spam bots on a live site: a made-up Latin name on a Russian message.
      {
        id: botId,
        formId: form.id,
        data: { name: "Brianric", company: "google", email: "bot@list.ru", telephone: "89185917559", interest: "Software development", message: "Реальные отзывы клиентов и продвижение сайта в поисковых системах по низкой цене, пишите нам" },
        meta,
        status: "ok",
        createdAt: Date.now(),
      },
      // A real-shaped Persian enquiry: the 8B model scored these 100 in production.
      { id: persianId, formId: form.id, data: { name: "میلاد کمالی", email: "milad@example.org", message: "درخواست تماس برای طراحی وب‌سایت و پورتال" }, meta, status: "ok", createdAt: Date.now() },
      { id: englishId, formId: form.id, data: { message: "cheap seo backlinks casino bonus click now" }, meta, status: "ok", createdAt: Date.now() },
    ]);

    const run = vi.fn(async () => ({ response: 100 }));
    await deliverBacklog({ ...env, AI: { run } as unknown as Ai } as Env, [form.id]);

    expect(await getSubmission(persianId)).toMatchObject({ status: "ok", spamScore: 1 });
    expect((await getSubmission(persianId))?.meta.spamReasons).toContain("ai:100");
    expect(await getSubmission(englishId)).toMatchObject({ status: "spam" });
    expect(await getSubmission(botId)).toMatchObject({ status: "spam" });
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("doesn't let the model bin a sign-up made only of short structured answers", async () => {
    const http = mockFetch();
    const form = await createForm({ userId: null, ownerEmail: `st-${crypto.randomUUID().slice(0, 8)}@example.com`, status: "active", settings: { aiSpamScoring: true } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const raffleId = newId();
    const botId = newId();
    const linkId = newId();
    const raffle = { Nombre: "Nicolas Uribe", Celular: "3105551234", email: "nicolas@example.org", Boletas: "2", Factura: "Sí (enlace en el correo)", "Interés solar en": "Empresa", "Pago mensual energía": "Más de $10 millones", "Quiere conocer": "—", "Cuándo contactar": "Este mes" };
    await db().insert(submissions).values([
      { id: raffleId, formId: form.id, data: raffle, meta, status: "ok", createdAt: Date.now() },
      // A lead-gen bot writes a pitch, so it isn't spared.
      { id: botId, formId: form.id, data: { name: "Opal Enos", company: "CENTRE", phone: "568258658", email: "x@leadgen.example", message: "We help businesses like yours get more leads every month with our proven outreach system, reply for a free audit and sample results" }, meta, status: "ok", createdAt: Date.now() },
      // Same shape as the raffle entry, but with a link in it. Its own address, so binning it first (ids made
      // in the same millisecond sort randomly) can't count against the raffle entrant as an earlier spammer.
      { id: linkId, formId: form.id, data: { ...raffle, email: "linker@example.org", Factura: "https://spam.example/offer" }, meta, status: "ok", createdAt: Date.now() },
    ]);

    await deliverBacklog({ ...env, AI: { run: vi.fn(async () => ({ response: 95 })) } as unknown as Ai } as Env, [form.id]);
    expect(await getSubmission(raffleId)).toMatchObject({ status: "ok", spamScore: 0.95 });
    expect(await getSubmission(botId)).toMatchObject({ status: "spam" });
    expect(await getSubmission(linkId)).toMatchObject({ status: "spam" });
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("doesn't spare a structured lead from a sender already in this form's spam folder", async () => {
    mockFetch();
    const form = await createForm({ settings: { notifyMode: "off" } });
    const other = await createForm({ settings: { notifyMode: "off" } });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const lead = (email: string) => ({ name: "RobertLiark", email, phone: "89123456789", company: "Home", interest: "Other" });
    const [binned, again, fresh, elsewhere] = [newId(), newId(), newId(), newId()];
    await db().insert(submissions).values([
      { id: binned, formId: form.id, data: lead("aveyekoha655@gmail.com"), meta, status: "spam", createdAt: Date.now() },
      { id: again, formId: form.id, data: lead(" AveyEkoha655@gmail.com"), meta, status: "ok", createdAt: Date.now() },
      { id: fresh, formId: form.id, data: lead("someone.new@example.org"), meta, status: "ok", createdAt: Date.now() },
      // Spam on one form says nothing about the same address on another.
      { id: elsewhere, formId: other.id, data: lead("aveyekoha655@gmail.com"), meta, status: "ok", createdAt: Date.now() },
    ]);

    const { env: aiEnv } = withAi({ response: "90" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true, notifyMode: "off" } }, again, null);
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true, notifyMode: "off" } }, fresh, null);
    await dispatchStored(aiEnv, { ...other, status: "active", settings: { aiSpamScoring: true, notifyMode: "off" } }, elsewhere, null);
    expect(await getSubmission(again)).toMatchObject({ status: "spam" });
    expect(await getSubmission(fresh)).toMatchObject({ status: "ok", spamScore: 0.9 });
    expect(await getSubmission(elsewhere)).toMatchObject({ status: "ok" });
  });

  it("bins a doubtful structured sign-up from a sender already in this form's spam folder", async () => {
    mockFetch();
    const form = await createForm({ settings: { notifyMode: "off" } });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    // The bot that reached a no-account form every other day: the same short lead, the price question in a
    // new language each time. With no free text to judge, the model's score swung between 40 and 90.
    const lead = (email: string, interest: string) => ({ name: "RobertLiark", email, phone: "89123456789", company: "Home", interest });
    const [binned, doubtful, calm, stranger] = [newId(), newId(), newId(), newId()];
    await db().insert(submissions).values([
      { id: binned, formId: form.id, data: lead("aveyekoha655@gmail.com", "Zure prezioa jakin nahi nuen"), meta: { ...meta, spamReasons: ["ai:90"] }, status: "spam", createdAt: Date.now() },
      { id: doubtful, formId: form.id, data: lead("aveyekoha655@gmail.com", "Volia saber el seu preu"), meta, status: "ok", createdAt: Date.now() },
      { id: calm, formId: form.id, data: lead("aveyekoha655@gmail.com", "Audit price list"), meta, status: "ok", createdAt: Date.now() },
      { id: stranger, formId: form.id, data: lead("someone.new@example.org", "Volia saber el seu preu"), meta, status: "ok", createdAt: Date.now() },
    ]);
    const settings = { aiSpamScoring: true, notifyMode: "off" as const };

    await dispatchStored(withAi({ response: "40" }).env, { ...form, status: "active", settings }, doubtful, null);
    await dispatchStored(withAi({ response: "40" }).env, { ...form, status: "active", settings }, stranger, null);
    // No doubts at all: the same address still gets through, in case its earlier message was binned by mistake.
    await dispatchStored(withAi({ response: "5" }).env, { ...form, status: "active", settings }, calm, null);

    expect(await getSubmission(doubtful)).toMatchObject({ status: "spam", spamScore: 0.4 });
    expect(await getSubmission(stranger)).toMatchObject({ status: "ok", spamScore: 0.4 });
    expect(await getSubmission(calm)).toMatchObject({ status: "ok" });
  });

  it("delivers a doubtful written message when only the model ever put its sender in spam", async () => {
    mockFetch();
    const form = await createForm({ settings: { notifyMode: "off" } });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    // A couple's film-list app that emails one of them when the other adds a film. The model binned five of
    // these at 90-100, then the "already in spam" rule binned one it scored 80: its own mistakes, repeated.
    const added = (film: string) => ({ message: `Dudu ortak listenize yeni bir film ekledi:\n\n🎬 ${film}\n\nListeyi aç: https://film-takip.example.org`, email: "dudu@example.org" });
    const [binned, next] = [newId(), newId()];
    await db().insert(submissions).values([
      { id: binned, formId: form.id, data: added("Hitman"), meta: { ...meta, spamReasons: ["ai:100"] }, status: "spam", createdAt: Date.now() },
      { id: next, formId: form.id, data: added("Başlangıç"), meta, status: "ok", createdAt: Date.now() },
    ]);

    await dispatchStored(withAi({ response: "80" }).env, { ...form, status: "active", settings: { aiSpamScoring: true, notifyMode: "off" } }, next, null);
    expect(await getSubmission(next)).toMatchObject({ status: "ok", spamScore: 0.8 });
  });

  it("goes by the owner's own verdict on a sender, whichever way it went", async () => {
    mockFetch();
    const form = await createForm({ settings: { notifyMode: "off" } });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const note = (email: string, message: string) => ({ email, message });
    const [movedToSpam, doubtful, rescued, alarming] = [newId(), newId(), newId(), newId()];
    await db().insert(submissions).values([
      // The owner moved this one to spam: a written message from the same sender now needs only a doubt.
      { id: movedToSpam, formId: form.id, data: note("pest@example.org", "Cheap backlinks for your site, reply today"), meta: { ...meta, ownerVerdict: "spam" as const }, status: "spam", createdAt: Date.now() },
      { id: doubtful, formId: form.id, data: note("pest@example.org", "Following up on my offer from last week, did you see it?"), meta, status: "ok", createdAt: Date.now() },
      // The owner took this one out of spam: the model doesn't get to bin that sender here again.
      { id: rescued, formId: form.id, data: note("dudu@example.org", "Dudu added a film to your list: https://film-takip.example.org"), meta: { ...meta, ownerVerdict: "not_spam" as const }, status: "ok", createdAt: Date.now() },
      { id: alarming, formId: form.id, data: note("dudu@example.org", "Dudu added a series to your list: https://film-takip.example.org"), meta, status: "ok", createdAt: Date.now() },
    ]);
    const settings = { aiSpamScoring: true, notifyMode: "off" as const };

    await dispatchStored(withAi({ response: "40" }).env, { ...form, status: "active", settings }, doubtful, null);
    await dispatchStored(withAi({ response: "100" }).env, { ...form, status: "active", settings }, alarming, null);
    expect(await getSubmission(doubtful)).toMatchObject({ status: "spam", spamScore: 0.4 });
    expect(await getSubmission(alarming)).toMatchObject({ status: "ok", spamScore: 1 });
  });

  it("recognises a structured sign-up, and nothing that has free text, links or earlier red flags", () => {
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] as string[] };
    const four = { a: "Ana", b: "300 555 1234", c: "Sí", d: "Casa" };
    expect(looksStructured({ data: four, meta })).toBe(true);
    expect(looksStructured({ data: { ...four, e: "ana@example.org" }, meta })).toBe(true);
    expect(looksStructured({ data: { a: "Ana", b: "Hi", c: "x" }, meta })).toBe(false); // too few fields
    expect(looksStructured({ data: { ...four, d: "word ".repeat(20) }, meta })).toBe(false); // free text
    expect(looksStructured({ data: { ...four, d: "see www.example.org" }, meta })).toBe(false); // a link
    expect(looksStructured({ data: four, meta: { ...meta, spamReasons: ["no_browser"] } })).toBe(false); // already suspicious
  });

  it("doesn't count a hidden field with the page's own address as a link or an answer", () => {
    const meta = { ipHash: null, country: null, userAgent: null, referrer: "https://builder.example/kontakt", special: {}, spamReasons: [] as string[] };
    const callback = { name: "Артем", phone: "+7 919 555-01-80", source: "contact-form", page: `https://builder.example/?utm_source=${"x".repeat(90)}#contact` };
    expect(looksStructured({ data: callback, meta })).toBe(true);
    // Another site's address is a link, and so is the page's own inside a sentence.
    expect(looksStructured({ data: { ...callback, page: "https://elsewhere.example/" }, meta })).toBe(false);
    expect(looksStructured({ data: { ...callback, source: "see https://builder.example/" }, meta })).toBe(false);
    // Unknown page: nothing to compare the address with.
    expect(looksStructured({ data: callback, meta: { ...meta, referrer: null } })).toBe(false);
  });

  it("only spares non-Latin messages whose sender's name is in the same kind of script", () => {
    const russian = "Реальные отзывы клиентов и продвижение сайта в поисковых системах";
    // Spared: the name matches the message, or there's no name to compare.
    expect(aiMayNotBinAlone({ name: "میلاد کمالی", message: "درخواست تماس برای طراحی وب‌سایت و پورتال" })).toBe(true);
    expect(aiMayNotBinAlone({ "Your name": "Иван Петров", message: russian })).toBe(true);
    expect(aiMayNotBinAlone({ message: "通道确认探测：请查 Gmail 点确认。" })).toBe(true);
    // Not spared: a Latin bot name on foreign text, or a Latin message to begin with.
    expect(aiMayNotBinAlone({ name: "Brianric", company: "google", message: russian })).toBe(false);
    expect(aiMayNotBinAlone({ Name: "JamesAnorn", message: russian })).toBe(false);
    expect(aiMayNotBinAlone({ name: "Robertkat", message: "Xin chào, chúng tôi cung cấp dịch vụ SEO giá rẻ" })).toBe(false);
  });

  it("spots text that's mostly in a non-Latin script", () => {
    expect(mostlyNonLatin({ name: "میلاد", message: "درخواست تماس برای طراحی وب‌سایت" })).toBe(true);
    expect(mostlyNonLatin({ message: "通道确认探测：请查 Gmail 点确认。" })).toBe(true);
    expect(mostlyNonLatin({ message: "Здравствуйте, нужен сайт" })).toBe(true);
    // Email addresses and Latin field names don't dilute it; a Latin message with one foreign name isn't it.
    expect(mostlyNonLatin({ email: "averylongaddress@example.com", message: "سلام" })).toBe(true);
    expect(mostlyNonLatin({ name: "李雷", message: "Hi, could you quote for a five-page website please?" })).toBe(false);
    expect(mostlyNonLatin({ message: "Bonjour, je voudrais un devis" })).toBe(false);
    expect(mostlyNonLatin({ phone: "09164203914" })).toBe(false);
  });

  it("only treats the owner's own address, or a +tag of the same inbox, as the owner", () => {
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    const from = (email: string, special: Record<string, string> = {}) => ({ data: { email }, meta: { ...meta, special } });
    expect(ownerIsTesting(from("Kim@Example.com"), "kim@example.com")).toBe(true);
    expect(ownerIsTesting(from("kim+test@example.com"), "kim@example.com")).toBe(true);
    expect(ownerIsTesting(from("x@y.z", { _replyto: "kim@example.com" }), "kim@example.com")).toBe(true);
    expect(ownerIsTesting(from("kimberly@example.com"), "kim@example.com")).toBe(false);
    expect(ownerIsTesting(from("kim@example.org"), "kim@example.com")).toBe(false);
    expect(ownerIsTesting(from("kim@example.com"), null)).toBe(false);
  });

  it("delivers the backlog unchecked when the form doesn't use AI scoring", async () => {
    const http = mockFetch();
    const form = await createForm({ userId: null, ownerEmail: `plain-${crypto.randomUUID().slice(0, 8)}@example.com`, status: "active", settings: {} });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: [] };
    await db().insert(submissions).values({ id: newId(), formId: form.id, data: { message: "hello" }, meta, status: "ok", createdAt: Date.now() });

    const run = vi.fn();
    await deliverBacklog({ ...env, AI: { run } as unknown as Ai } as Env, [form.id]);
    expect(run).not.toHaveBeenCalled();
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("records what the model thought, even when it isn't spam", async () => {
    mockFetch();
    const owner = await createUser();
    const form = await createForm({ userId: owner.id, settings: { notifyMode: "off" } });
    const res = await postJson(form.id, { message: "Can you quote for a five page site?" });
    const { id } = await res.json<{ id: string }>();

    const { env: aiEnv } = withAi({ response: "35" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true } }, id, null);

    const row = await getSubmission(id);
    // Scored and kept in the inbox: the dashboard shows "a bit suspicious" rather than a bare zero.
    expect(row).toMatchObject({ status: "ok", spamScore: 0.35 });
    expect(row?.meta.spamReasons).toContain("ai:35");
  });

  it("delivers normally when the model thinks it's fine", async () => {
    const http = mockFetch();
    const owner = await createUser();
    const form = await createForm({ userId: owner.id, settings: { notifyMode: "off" } });
    await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    const res = await postJson(form.id, { message: "Do you ship to Canada?" });
    const { id } = await res.json<{ id: string }>();

    // Turn notifications on for real now that the submission is stored.
    await db().update(forms).set({ settings: { aiSpamScoring: true } }).where(eq(forms.id, form.id));
    const { env: aiEnv, run } = withAi({ response: "3" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: { aiSpamScoring: true } }, id, null);
    expect(run).toHaveBeenCalledOnce();
    expect((await getSubmission(id))?.deliveries[0]?.status).toBe("sent");
    expect(http.to("discord.com")).toHaveLength(1);
  });

  it("is skipped for forms that haven't turned it on", async () => {
    mockFetch();
    const form = await createForm({ settings: { notifyMode: "off" } });
    await postJson(form.id, { message: "hi" });
    const [row] = await listSubmissions(form.id);
    const { env: aiEnv, run } = withAi({ response: "99" });
    await dispatchStored(aiEnv, { ...form, status: "active", settings: {} }, row!.id, null);
    expect(run).not.toHaveBeenCalled();
    expect((await getSubmission(row!.id))?.status).toBe("ok");
  });
});
