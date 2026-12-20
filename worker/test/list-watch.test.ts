/**
 * What the operator hears about a list beyond its counts: a burst of sign-ups, and a sign-up form that asks
 * for things a waitlist has no use for. Neither refuses anything, and neither carries what a person typed.
 */
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, like } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { forms, subscribers, usageDaily } from "../src/db/schema";
import { REFUSED_FIELD_SCOPE, sensitiveFields } from "../src/pipeline/list-watch";
import { watchFieldName } from "../src/pipeline/spam";
import { createForm, createUser, db, mockFetch, randomIp, waitFor } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
});

let counter = 0;
const unique = (domain = "watch.dev") => `person${Date.now()}${counter++}@${domain}`;

const signUp = (list: string, body: unknown, headers: Record<string, string> = {}) =>
  SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), ...headers },
    body: JSON.stringify(body),
  });

const createList = (overrides: Partial<typeof forms.$inferInsert> = {}) => createForm({ name: "Launch waitlist", kind: "list", ...overrides });

type Embed = { title: string; description?: string; fields: { name: string; value: string }[]; url?: string };
const alerts = (http: ReturnType<typeof mockFetch>, title: string) =>
  http
    .to("alerts.example.com")
    .map((r) => (r.body as { embeds: Embed[] }).embeds[0]!)
    .filter((e) => e.title.includes(title));
const field = (embed: Embed, name: string) => embed.fields.find((f) => f.name === name)?.value;

/** Today's caps and once-a-day markers for these alerts start fresh, so an earlier test can't mute them. */
async function freshAlerts() {
  await db().delete(usageDaily).where(and(eq(usageDaily.scope, "ops_alert"), like(usageDaily.scopeId, "list_%")));
}

/** `people` sign-ups on a list, in places 1 to `people`, all `minutesAgo` old, from three IP addresses, one in four naming a page. */
async function fill(listId: string, people: number, minutesAgo: number) {
  await env.DB.prepare(
    `INSERT INTO subscribers (id, list_id, email, inbox, fields, position, source, ip_hash, created_at)
     WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?2)
     SELECT ?1 || printf('%05d', i), ?1, 'p' || i || '@burst.dev', 'p' || i || '@burst.dev', '{}', i,
            CASE WHEN i % 4 = 0 THEN 'https://launch.dev/join' END, 'ip' || (i % 3), ?3 FROM n`,
  )
    .bind(listId, people, Date.now() - minutesAgo * 60_000)
    .run();
  await db().update(forms).set({ subscriberCount: people }).where(eq(forms.id, listId));
}

describe("a burst of sign-ups", () => {
  const step = getLimits(env).listSurgeSignUps;

  it("tells the operator when a list's last hundred places were all taken within the hour", async () => {
    const http = mockFetch();
    await freshAlerts();
    const owner = await createUser({ email: unique("maker.dev") });
    const list = await createList({ userId: owner.id });
    await fill(list.id, step - 1, 12);

    const res = await signUp(list.id, { email: unique() }, { referer: "https://launch.dev/join" });
    expect(await res.json()).toMatchObject({ ok: true, position: step, count: step });

    const alert = await waitFor(async () => alerts(http, "Sign-up list is filling fast")[0]);
    expect(alert.description).toContain(`${step} people signed up in 12 minutes`);
    expect(alert.description).toContain("Nothing has been stopped");
    expect(field(alert, "List")).toBe(`Launch waitlist (/l/${list.id})`);
    expect(field(alert, "People")).toBe(`${step} of ${getLimits(env).subscribersPerList.toLocaleString("en-GB")}`);
    // Three IP hashes seeded, plus this request's (none in tests, where IPs aren't hashed, or one).
    expect(field(alert, "IP addresses")).toMatch(new RegExp(`^[34] behind the last ${step}$`));
    expect(field(alert, "Named no page")).toBe(`${step - 1 - Math.floor((step - 1) / 4)} of ${step}`);
    expect(field(alert, "Mostly from")).toBe("launch.dev");
    expect(alert.url).toContain(`/app/admin/form?id=${list.id}`);
    // Nobody's address is in it: the owner's is masked, and no one on the list is named.
    expect(JSON.stringify(alert)).not.toContain("@burst.dev");
    expect(JSON.stringify(alert)).not.toContain(owner.email);
    // Nothing was refused: the next sign-up goes on as usual.
    expect((await signUp(list.id, { email: unique() })).status).toBe(200);
  });

  it("says nothing when the same hundred took longer than that", async () => {
    const http = mockFetch();
    await freshAlerts();
    const list = await createList({ userId: (await createUser({ email: unique("maker.dev") })).id });
    await fill(list.id, step - 1, getLimits(env).listSurgeMinutes + 30);
    expect((await signUp(list.id, { email: unique() })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 150));
    expect(alerts(http, "Sign-up list is filling fast")).toEqual([]);
  });

  it("only looks every hundredth place, and not when most of the run was removed", async () => {
    const http = mockFetch();
    await freshAlerts();
    const list = await createList({ userId: (await createUser({ email: unique("maker.dev") })).id });
    await fill(list.id, step - 2, 5);
    // Place 99: no look.
    expect(await (await signUp(list.id, { email: unique() })).json()).toMatchObject({ position: step - 1 });
    // The owner tidied most of them away: place 100 has little behind it.
    await db()
      .delete(subscribers)
      .where(and(eq(subscribers.listId, list.id), like(subscribers.email, "p%@burst.dev"), like(subscribers.ipHash, "ip%")));
    await env.DB.prepare("INSERT INTO subscribers (id, list_id, email, inbox, position, created_at) VALUES (?1, ?2, 'kept@burst.dev', 'kept@burst.dev', ?3, ?4)")
      .bind(`${list.id}kept`, list.id, step - 2, Date.now())
      .run();
    expect(await (await signUp(list.id, { email: unique() })).json()).toMatchObject({ position: step });
    await new Promise((r) => setTimeout(r, 150));
    expect(alerts(http, "Sign-up list is filling fast")).toEqual([]);
  });
});

describe("a sign-up form that asks for sensitive-looking fields", () => {
  it("picks out names a waitlist has little reason to ask for, and leaves ordinary ones", () => {
    for (const name of ["otp", "OTP code", "one_time_code", "security-answer", "passport_number", "IBAN", "pin", "2fa", "bank", "account_number", "card"]) {
      expect(watchFieldName(name), name).toBe(true);
    }
    for (const name of ["plan", "company", "referral_code", "invite code", "postcode", "country", "username", "use", "pinterest", "passion", "role"]) {
      expect(watchFieldName(name), name).toBe(false);
    }
    expect(sensitiveFields({ fields: { plan: "pro", otp: "1" }, refused: ["password"] })).toEqual({ refused: ["password"], watch: ["otp"] });
  });

  it("refuses a password field, keeps no trace of what was typed, and tells the operator once a day", async () => {
    const http = mockFetch();
    await freshAlerts();
    const owner = unique("phish.dev");
    const list = await createList({ userId: null, ownerEmail: owner, status: "active", name: `List for ${owner}` });

    const first = await signUp(list.id, { email: unique(), plan: "pro", Password: "hunter2-secret", otp_code: "481516" }, { referer: "https://login-portal.dev/verify" });
    expect(first.status).toBe(200);
    const [row] = await db().select().from(subscribers).where(eq(subscribers.listId, list.id)).all();
    // The password-like field is never stored; the other fields are the owner's, as always.
    expect(row!.fields).toEqual({ plan: "pro", otp_code: "481516" });

    const alert = await waitFor(async () => alerts(http, "asks for sensitive-looking fields")[0]);
    expect(alert.description).toContain("password-like fields");
    expect(field(alert, "List")).toBe(`/l/${list.id}`);
    expect(field(alert, "Asked for, not kept")).toBe("password");
    expect(field(alert, "Kept")).toBe("otp\\_code");
    expect(field(alert, "Site")).toBe("login-portal.dev");
    // Names only: nothing anyone typed reaches the alert.
    expect(JSON.stringify(alert)).not.toContain("hunter2");
    expect(JSON.stringify(alert)).not.toContain("481516");

    // A second one the same day is counted for the admin console, without a second alert.
    await signUp(list.id, { email: unique(), password: "another-secret" });
    const counted = await waitFor(async () => {
      const kept = await db().select().from(usageDaily).where(and(eq(usageDaily.scope, REFUSED_FIELD_SCOPE), eq(usageDaily.scopeId, `${list.id}:password`))).get();
      return kept?.emails === 2 ? kept : null;
    });
    expect(counted.emails).toBe(2);
    await new Promise((r) => setTimeout(r, 100));
    expect(alerts(http, "asks for sensitive-looking fields")).toHaveLength(1);
    expect(JSON.stringify(await db().select().from(usageDaily).where(eq(usageDaily.scope, REFUSED_FIELD_SCOPE)).all())).not.toContain("secret");
  });

  it("says so when the fields are only the kind worth a look, and nothing for an ordinary form", async () => {
    const http = mockFetch();
    await freshAlerts();
    const list = await createList({ userId: (await createUser({ email: unique("maker.dev") })).id });
    await signUp(list.id, { email: unique(), name: "Ana", plan: "pro", company: "Studio" });
    await new Promise((r) => setTimeout(r, 100));
    expect(alerts(http, "asks for sensitive-looking fields")).toEqual([]);

    await signUp(list.id, { email: unique(), "security answer": "Rex" });
    const alert = await waitFor(async () => alerts(http, "asks for sensitive-looking fields")[0]);
    expect(alert.description).toContain("fields a waitlist rarely needs");
    expect(field(alert, "Asked for, not kept")).toBeUndefined();
    expect(field(alert, "Kept")).toBe("security answer");
    expect(JSON.stringify(alert)).not.toContain("Rex");
  });
});
