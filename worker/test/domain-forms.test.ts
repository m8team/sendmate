import { env, SELF } from "cloudflare:test";
import { sharedMailDomain } from "@sendm8/shared";
import { messagesFor } from "@sendm8/shared/i18n";
import { and, eq, like } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { forms, usageDaily } from "../src/db/schema";
import { newFormId } from "../src/lib/ids";
import { hourKey } from "../src/lib/time";
import { claimDomainForm, companyDomain, DOMAIN_FORMS_SCOPE, releaseDomainForm } from "../src/pipeline/domain-forms";
import { claimFormsForAddresses, confirmZeroSignup } from "../src/pipeline/zero-signup";
import { createUser, db, mockFetch, postForm, postJson, waitFor } from "./helpers";

type Failure = { ok: false; error: { code: string; message: string } };
const company = () => `${newFormId().toLowerCase()}.dev`;
const formAt = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
const rowsAt = (domain: string) =>
  db()
    .select()
    .from(usageDaily)
    .where(and(eq(usageDaily.scope, DOMAIN_FORMS_SCOPE), like(usageDaily.scopeId, `${domain} %`)))
    .all();
const signUp = (owner: string) =>
  SELF.fetch(`https://sendm8.test/l/${owner}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": "198.51.100.61" },
    body: JSON.stringify({ email: `fan-${newFormId().toLowerCase()}@elsewhere.dev` }),
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("which domains count", () => {
  it("leaves out domains whose addresses belong to unrelated people", () => {
    for (const domain of ["gmail.com", "QQ.com.", "vip.qq.com", "agent.qq.com", "foxmail.com", "naver.com", "wanadoo.fr", "yahoo.co.uk", "hotmail.se", "live.nl", "outlook.com.br", "muse.ai", "mail.grokbot.com"]) {
      expect(sharedMailDomain(domain), domain).toBe(true);
      expect(companyDomain(`kim@${domain}`), domain).toBeNull();
    }
  });

  it("counts a company's, in any spelling, and isn't fooled by a provider's name inside one", () => {
    expect(companyDomain("Sales@Example.COM.")).toBe("example.com");
    for (const domain of ["notgmail.com", "gmail.com.example.dev", "yahoo-support.dev", "live.example.com", "com"]) expect(sharedMailDomain(domain), domain).toBe(false);
    expect(companyDomain("no-at-sign")).toBeNull();
  });
});

describe("counting new endpoints at a domain", () => {
  const start = Date.UTC(2026, 11, 29, 23, 40);
  const minute = 60_000;

  it("allows three addresses within any hour, over midnight too, and frees a place as each hour passes", async () => {
    mockFetch();
    const domain = company();
    const claim = (name: string, at: number) => claimDomainForm(env, `${name}@${domain}`, start + at * minute);
    expect(await claim("info", 0)).toBe(true);
    expect(await claim("sales", 10)).toBe(true);
    expect(await claim("events", 30)).toBe(true);
    expect(await claim("admin", 31)).toBe(false);
    expect(await claim("admin", 59)).toBe(false);
    // info's hour is up; the refusals above took no place of their own.
    expect(await claim("admin", 61)).toBe(true);
    expect(await claim("bookings", 62)).toBe(false);
  });

  it("counts an address once, however often it's tried, and +tags apart", async () => {
    mockFetch();
    const domain = company();
    for (let i = 0; i < 5; i++) expect(await claimDomainForm(env, i % 2 ? `Info@${domain}` : `info@${domain.toUpperCase()}`, start + i * minute)).toBe(true);
    expect(await claimDomainForm(env, `info+a@${domain}`, start)).toBe(true);
    expect(await claimDomainForm(env, `info+b@${domain}`, start)).toBe(true);
    expect(await claimDomainForm(env, `info+c@${domain}`, start)).toBe(false);
  });

  it("gives out exactly three places when many ask at once", async () => {
    mockFetch();
    const domain = company();
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => claimDomainForm(env, `a${i}@${domain}`, start)));
    expect(results.filter(Boolean)).toHaveLength(3);
  });

  it("keeps similar domains apart, stores no address, gives a place back, and is off at 0", async () => {
    mockFetch();
    const domain = company();
    for (const name of ["a", "b", "c"]) expect(await claimDomainForm(env, `${name}@${domain}`, start)).toBe(true);
    for (const other of [`x${domain}`, `mail.${domain}`, `${domain}.au`]) expect(await claimDomainForm(env, `a@${other}`, start), other).toBe(true);
    const rows = await rowsAt(domain);
    expect(rows).toHaveLength(3);
    expect(JSON.stringify(rows)).not.toContain("@");

    const off = { ...env, LIMITS_JSON: '{"newFormsPerDomainPerHour": 0}' } as Env;
    expect(await claimDomainForm(off, `d@${domain}`, start)).toBe(true);
    expect(await claimDomainForm(env, `d@${domain}`, start)).toBe(false);
    await releaseDomainForm(env, `a@${domain}`, start);
    expect(await claimDomainForm(env, `d@${domain}`, start)).toBe(true);
  });
});

describe("a script working through one company's addresses", () => {
  it("is stopped at the fourth, by message, test post or list, from any network, and alerts once", async () => {
    const http = mockFetch();
    const domain = company();
    const alerts = () => http.to("alerts.example.com").filter((r) => r.rawBody?.includes(`Too many new email endpoints for ${domain}`));
    // Each request comes from its own address, as the helpers send them, and says something different.
    expect((await postJson(`info@${domain}`, { name: "x", message: "one", _test: true })).status).toBe(200);
    expect((await postJson(`sales@${domain}`, { message: "Do you deliver on Sundays?" })).status).toBe(200);
    expect((await signUp(`news@${domain}`)).status).toBe(200);
    await waitFor(async () => (http.emails().filter((e) => e.to[0]!.endsWith(domain)).length === 3 ? true : undefined));

    for (const res of [
      await postJson(`admin@${domain}`, { name: "x", message: "two", _test: true }),
      await postJson(`BOOKINGS@${domain.toUpperCase()}`, { message: "hello there" }),
      await signUp(`events@${domain}`),
    ]) {
      expect(res.status).toBe(429);
      expect((await res.json<Failure>()).error.code).toBe("domain_forms_paused");
      expect(res.headers.get("retry-after")).toBe("3600");
    }
    const french = await postForm(`ventes@${domain}`, { message: "bonjour" }, { "accept-language": "fr" });
    expect(french.status).toBe(429);
    expect(await french.text()).toContain(messagesFor("fr").visitor.domain_forms_paused.slice(0, 40));
    for (const name of ["admin", "bookings", "events", "ventes"]) expect(await formAt(`${name}@${domain}`)).toBeUndefined();

    await waitFor(async () => alerts().length > 0 || undefined);
    await new Promise((r) => setTimeout(r, 100));
    expect(alerts()).toHaveLength(1);
    expect(http.emails().filter((e) => e.to[0]!.endsWith(domain))).toHaveLength(3);

    // What's already open there carries on, and other companies open as usual.
    expect((await postJson(`info@${domain}`, { message: "a real enquiry" })).status).toBe(200);
    expect((await postJson(`info@${company()}`, { message: "from someone else" })).status).toBe(200);
  });

  it("never holds up an owner who confirms as they go, or signs in", async () => {
    const http = mockFetch();
    const domain = company();
    const confirm = async (address: string) => {
      const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === address));
      expect(await confirmZeroSignup(env, sent.text.match(/\/confirm\/([\w-]+)/)![1]!)).not.toBeNull();
    };
    for (const name of ["info", "sales", "jobs"]) expect((await postJson(`${name}@${domain}`, { message: `for ${name}` })).status).toBe(200);
    expect((await postJson(`press@${domain}`, { message: "for press" })).status).toBe(429);
    await confirm(`info@${domain}`);
    expect((await postJson(`press@${domain}`, { message: "for press" })).status).toBe(200);
    expect((await postJson(`help@${domain}`, { message: "for help" })).status).toBe(429);

    // Signing in with an address claims its form, which proves as much as confirming it.
    const owner = await createUser({ email: `sales@${domain}` });
    expect((await claimFormsForAddresses(env, owner.id, [`sales@${domain}`])).formIds).toHaveLength(1);
    expect((await postJson(`help@${domain}`, { message: "for help" })).status).toBe(200);
  });

  it("lets the message through when the count fails", async () => {
    mockFetch();
    const broken = { ...env, DB: { prepare: () => { throw new Error("D1_ERROR: no count today"); } } } as unknown as Env;
    expect(await claimDomainForm(broken, `info@${company()}`, Date.now())).toBe(true);
  });

  it("costs the sender none of their network's day, and holds nobody at a mail provider", async () => {
    mockFetch();
    const domain = company();
    const ip = "198.51.100.62";
    for (const name of ["a", "b", "c"]) await claimDomainForm(env, `${name}@${domain}`, Date.now());
    for (let i = 0; i < 6; i++) expect((await postJson(`d${i}@${domain}`, { message: `hi ${i}` }, { "cf-connecting-ip": ip })).status).toBe(429);
    for (let i = 0; i < getLimits(env).zeroSignupFormsPerIpPerDay; i++) {
      const words = ["roses", "timber", "plumbing", "lessons", "catering", "pottery", "guitars"][i];
      expect((await postJson(`${newFormId().toLowerCase()}@foxmail.com`, { message: `Asking about ${words}` }, { "cf-connecting-ip": ip })).status).toBe(200);
    }
  });

  it("gives the domain's place back when the whole site is paused", async () => {
    mockFetch();
    const domain = company();
    await db().insert(usageDaily).values({ scope: "zero_signup_hour", scopeId: "all", day: hourKey(Date.now()), emails: getLimits(env).zeroSignupFormsPerHour });
    expect((await (await postJson(`info@${domain}`, { message: "hi" })).json<Failure>()).error.code).toBe("new_forms_paused");
    expect((await (await signUp(`news@${domain}`)).json<Failure>()).error.code).toBe("new_forms_paused");
    expect(await rowsAt(domain)).toHaveLength(0);
  });
});
