import { env } from "cloudflare:workers";
import { eq, inArray } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { submissions, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { dayKey } from "../src/lib/time";
import { BOT_SENDER_DAYS, BOT_SENDER_SCOPE, BOT_SENDERS_DAILY_CAP, BOT_SENDERS_TOTAL_SCOPE, botSenderKey, provesBotSender, recordBotSender } from "../src/pipeline/bot-senders";
import { assessSpam } from "../src/pipeline/spam";
import { createForm, db, listSubmissions, mockFetch, postForm, postJson, waitFor } from "./helpers";

const DAY = 24 * 60 * 60 * 1000;
const BROWSER = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15", referer: "https://yourstudio.com/contact" };

// Made-up addresses in the tool's shape.
const BOT = "mizuvaketo417@gmail.com";
/** A lead as the tool fills it in, on a form that asks for enough to give it away. */
const lead = (email: string) => ({ name: "Robertkat", company: "google", email, phone: "541137541", message: "Hi, I wanted to know your price." });
/** The same bot on a form with only an email field to fill. */
const short = (email: string) => ({ topic: "Other", email, message: "Hi, I wanted to know your price." });

const rows = (scope = BOT_SENDER_SCOPE) => db().select().from(usageDaily).where(eq(usageDaily.scope, scope));
/** The newest message a form got. */
const latest = async (formId: string) => (await listSubmissions(formId)).sort((a, b) => a.id.localeCompare(b.id)).at(-1)!;

/** Posts as a browser would and returns the message as it was stored. */
async function send(formId: string, body: Record<string, string>) {
  expect((await postForm(formId, body, BROWSER)).status).toBeLessThan(400);
  return latest(formId);
}

async function record(email: string, formId: string, now = Date.now()) {
  await recordBotSender(env, (await botSenderKey(env, email))!, formId, now);
}

beforeEach(async () => {
  mockFetch();
  await db().delete(usageDaily).where(inArray(usageDaily.scope, [BOT_SENDER_SCOPE, BOT_SENDERS_TOTAL_SCOPE]));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a bot's address on other forms", () => {
  it("goes to spam on every other form once a bot rule has caught it on one", async () => {
    const [first, second] = [await createForm(), await createForm()];
    expect((await send(second.id, short(BOT))).status).toBe("ok");

    expect((await send(first.id, lead(BOT))).status).toBe("spam");
    const [stored] = await waitFor(async () => (await rows()).length === 1 && rows());
    // Only a keyed hash of the address is kept.
    expect(stored!.scopeId).toMatch(new RegExp(`^[0-9a-f]{32}:${first.id}$`));

    // Stored where the owner can see it, and not queued for delivery.
    expect(await send(second.id, short(BOT))).toMatchObject({ status: "spam", spamScore: 0.8, retryAt: null, meta: { spamReasons: ["bot_sender"] } });
    // Being caught by the record adds nothing to it.
    expect(await rows()).toHaveLength(1);
  });

  it("reads the address from _replyto too", async () => {
    const [first, second] = [await createForm(), await createForm()];
    await record(BOT, first.id);
    expect((await send(second.id, { _replyto: BOT, message: "Hi, I wanted to know your price." })).meta.spamReasons).toEqual(["bot_sender"]);
  });

  it("reads the address from email when the page's hidden _replyto is blank", async () => {
    const [first, second] = [await createForm(), await createForm()];
    await record(BOT, first.id);
    expect((await send(second.id, { _replyto: "", ...short(BOT) })).meta.spamReasons).toEqual(["bot_sender"]);
    // A real visitor on the same page is still let through.
    expect((await send(second.id, { _replyto: "", ...short("alex@site.co") })).status).toBe("ok");
  });

  it("leaves other senders, and the form that caught it, to the usual checks", async () => {
    const [first, second] = [await createForm(), await createForm()];
    await record(BOT, first.id);
    expect((await send(second.id, short("alex@site.co"))).status).toBe("ok");
    // The same shape, but not an address on record: a genuine one can look like this.
    expect((await send(second.id, short("ranivosemu208@gmail.com"))).status).toBe("ok");
    expect((await send(first.id, short(BOT))).status).toBe("ok");
  });

  it("forgets an address after a while", async () => {
    const [first, second] = [await createForm(), await createForm()];
    await record(BOT, first.id, Date.now() - (BOT_SENDER_DAYS + 1) * DAY);
    expect(await rows()).toHaveLength(1);
    expect((await send(second.id, short(BOT))).status).toBe("ok");
    await record(BOT, first.id, Date.now() - (BOT_SENDER_DAYS - 1) * DAY);
    expect((await send(second.id, short(BOT))).status).toBe("spam");
  });

  it("keeps to the honeypot and the held checks", () => {
    const check = (fields: Record<string, string>, special = {}) => assessSpam({ fields, special, files: [], droppedFiles: [] }, {}, { ...BROWSER, userAgent: BROWSER["user-agent"], botSender: true });
    expect(check(short(BOT), { _gotcha: "x" })).toMatchObject({ reasons: ["honeypot"], drop: true });
    expect(check({ ...short(BOT), password: "hunter2" })).toMatchObject({ status: "held", reasons: ["sensitive_field:password"] });
  });
});

describe("what puts an address on record", () => {
  it("never an ordinary address, however bot-like the message posted in its name", async () => {
    const [first, second] = [await createForm(), await createForm()];
    for (const victim of ["maria.lopez@gmail.com", "sam1987@gmail.com", "mizuvaketo417@outlook.com"]) {
      expect(await botSenderKey(env, victim)).toBeNull();
      expect((await send(first.id, lead(victim))).status).toBe("spam");
      expect((await send(second.id, short(victim))).status).toBe("ok");
    }
    expect(await rows()).toEqual([]);
  });

  it("only the tool's own signs, not counting the address itself", () => {
    expect(provesBotSender(["bot_lead:company+name+address"])).toBe(true);
    expect(provesBotSender(["links:3", "bot_lead:phone+address"])).toBe(true);
    // Someone at Google whose real address happens to have the shape.
    expect(provesBotSender(["bot_lead:company+address"])).toBe(false);
    expect(provesBotSender(["bot_lead:name+address"])).toBe(false);
    for (const reason of ["ai:100", "links:9", "phrases:3", "gibberish", "bot_sign:name", "bot_sender", "placeholder_phone", "leadgen_sender"]) expect(provesBotSender([reason]), reason).toBe(false);
  });

  it("not spam by the AI check, the owner or the general checks", async () => {
    const [first, second] = [await createForm(), await createForm()];
    const meta = { ipHash: null, country: null, userAgent: null, referrer: null, special: {} };
    await db()
      .insert(submissions)
      .values([
        { id: newId(), formId: first.id, data: short(BOT), meta: { ...meta, spamReasons: ["ai:100"] }, spamScore: 1, status: "spam", createdAt: Date.now() },
        { id: newId(), formId: first.id, data: short(BOT), meta: { ...meta, spamReasons: [], ownerVerdict: "spam" as const }, status: "spam", createdAt: Date.now() },
      ]);
    const links = "https://a.dev https://b.dev https://c.dev https://d.dev https://e.dev https://f.dev casino backlinks";
    expect((await send(first.id, { email: BOT, message: links })).status).toBe("spam");
    expect((await send(second.id, short(BOT))).status).toBe("ok");
    expect(await rows()).toEqual([]);
  });

  it("not a test post, which stores nothing", async () => {
    const form = await createForm();
    const res = await postJson(form.id, { ...lead(BOT), _test: "1" }, BROWSER);
    expect(await res.json()).toMatchObject({ test: true, stored: false, spam: { verdict: "spam" } });
    // A real one from another address afterwards, so the test before it has had its chance to be written.
    await send(form.id, lead("ranivosemu208@gmail.com"));
    await waitFor(async () => (await rows()).length > 0);
    expect((await rows()).map((row) => row.scopeId)).toEqual([`${await botSenderKey(env, "ranivosemu208@gmail.com")}:${form.id}`]);
  });
});

describe("an owner's not-spam verdict on a recorded sender", () => {
  const rescued = (formId: string) =>
    db()
      .insert(submissions)
      .values({
        id: newId(),
        formId,
        data: short(BOT),
        meta: { ipHash: null, country: null, userAgent: null, referrer: null, special: {}, spamReasons: ["bot_sender"], ownerVerdict: "not_spam" },
        status: "ok",
        createdAt: Date.now(),
      });

  it("lets the sender through on that owner's form, and nobody else's", async () => {
    const [first, second, third] = [await createForm(), await createForm(), await createForm()];
    await record(BOT, first.id);
    await rescued(second.id);
    expect((await send(second.id, short(BOT))).status).toBe("ok");
    expect((await send(third.id, short(BOT))).status).toBe("spam");
  });

  it("takes back what was recorded on their own form", async () => {
    const [first, second, third] = [await createForm(), await createForm(), await createForm()];
    await record(BOT, first.id);
    await rescued(first.id);
    expect((await send(third.id, short(BOT))).status).toBe("ok");
    // Another form's record still stands.
    await record(BOT, second.id);
    expect((await send(third.id, short(BOT))).status).toBe("spam");
  });
});

describe("recording", () => {
  it("never throws when the database does", async () => {
    const broken = { DB: { prepare: () => { throw new Error("D1 is down"); } } as unknown as D1Database };
    await expect(recordBotSender(broken, "0".repeat(32), "form")).resolves.toBeUndefined();
  });

  it("answers and stores the message as usual when recording fails", async () => {
    const form = await createForm();
    const prepare = env.DB.prepare.bind(env.DB);
    const spy = vi.spyOn(env.DB, "prepare").mockImplementation((query) => {
      // recordBotSender's own statement: the route's lookups and writes are built by Drizzle.
      if (query.includes("RETURNING emails")) throw new Error("D1 is down");
      return prepare(query);
    });
    expect((await send(form.id, lead(BOT))).status).toBe("spam");
    expect(spy.mock.calls.some(([query]) => query.includes("RETURNING emails"))).toBe(true);
    expect(await rows()).toEqual([]);
  });

  it("writes once a day per sender and form, and stops at the daily cap", async () => {
    // Days of their own: an isolate remembers when the day is full.
    const [one, full] = [Date.UTC(2031, 0, 1), Date.UTC(2031, 0, 2)];
    for (let i = 0; i < 3; i++) await recordBotSender(env, "a".repeat(32), "form", one);
    expect(await rows()).toMatchObject([{ emails: 1 }]);
    expect(await rows(BOT_SENDERS_TOTAL_SCOPE)).toMatchObject([{ scopeId: "all", emails: 1 }]);

    await db().insert(usageDaily).values({ scope: BOT_SENDERS_TOTAL_SCOPE, scopeId: "all", day: dayKey(full), emails: BOT_SENDERS_DAILY_CAP - 1 });
    for (const sender of ["b", "c", "d"]) await recordBotSender(env, sender.repeat(32), "form", full);
    expect((await rows()).filter((row) => row.day === dayKey(full)).map((row) => row.scopeId)).toEqual([`${"b".repeat(32)}:form`]);
  });
});
