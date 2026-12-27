import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOCALES, messagesFor } from "@sendm8/shared/i18n";
import { getLimits } from "../src/config";
import { storageUsage, submissions, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { needMoreAddress, needMoreLink } from "../src/lib/need-more";
import { dayKey, monthStartKey } from "../src/lib/time";
import { sendDueDigests } from "../src/pipeline/digest";
import { sendAccountLimitWarnings, sendLimitWarnings, sendStorageWarnings } from "../src/pipeline/limit-warnings";
import { addAddress, addEmailChannel, createForm, createUser, db, getSubmission, mockFetch, postJson, waitFor } from "./helpers";

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const cap = getLimits(env).submissionsPerUnclaimedFormPerMonth;
const month = monthStartKey(Date.now());

const owner = () => `raffle-${crypto.randomUUID().slice(0, 8)}@limit-warn.dev`;

async function noAccountForm(used: number, overrides: Parameters<typeof createForm>[0] = {}) {
  const ownerEmail = owner();
  const form = await createForm({ userId: null, ownerEmail, status: "active", ...overrides });
  await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: month, submissions: used });
  // The site its visitors came from, for the email's subject.
  await db()
    .insert(submissions)
    .values({ id: newId(), formId: form.id, data: { name: "Ana" }, meta: { ipHash: null, country: null, userAgent: null, referrer: "https://sorteo.ferragro.dev/", special: {}, spamReasons: [] }, status: "ok", createdAt: Date.now() });
  return { form, ownerEmail };
}

describe("warning no-account forms before they hit the monthly cap", () => {
  it("emails at 80%, and again at the cap, never twice for the same level, and alerts the operator", async () => {
    const http = mockFetch();
    const { form, ownerEmail } = await noAccountForm(Math.ceil(cap * 0.8));

    expect(await sendLimitWarnings(env)).toBeGreaterThanOrEqual(1);
    const first = http.emails().filter((e) => e.to[0] === ownerEmail);
    expect(first).toHaveLength(1);
    expect(first[0]!.subject).toBe(`Your form on sorteo.ferragro.dev has used ${Math.ceil(cap * 0.8)} of ${cap} free submissions`);
    expect(first[0]!.text).toContain(`lifts the limit to ${getLimits(env).submissionsPerFormPerMonth.toLocaleString("en-GB")} a month`);
    expect(first[0]!.text).toContain(`only ${getLimits(env).instantEmailsPerUserPerDay} instant emails`);
    expect(first[0]!.text).toContain("/app/sign-in");
    await waitFor(async () => (http.to("alerts.example.com").length > 0 ? true : undefined));

    // Same level again: nothing more.
    await sendLimitWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === ownerEmail)).toHaveLength(1);

    // At the cap: one more, worded as reached.
    await db().update(usageDaily).set({ submissions: cap }).where(eqForm(form.id));
    await sendLimitWarnings(env);
    const all = http.emails().filter((e) => e.to[0] === ownerEmail);
    expect(all).toHaveLength(2);
    expect(all[1]!.subject).toBe("Your form on sorteo.ferragro.dev has hit its monthly limit");
    expect(all[1]!.text).toContain("turned away");

    await sendLimitWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === ownerEmail)).toHaveLength(2);
  });

  it("warns again the next month", async () => {
    const http = mockFetch();
    const { ownerEmail, form } = await noAccountForm(cap);
    await sendLimitWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === ownerEmail)).toHaveLength(1);

    const nextMonth = new Date();
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1, 5);
    await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: monthStartKey(nextMonth.getTime()), submissions: cap });
    await sendLimitWarnings(env, nextMonth.getTime());
    expect(http.emails().filter((e) => e.to[0] === ownerEmail)).toHaveLength(2);
  });

  it("stays quiet for forms under 80%, claimed forms, unconfirmed forms and other months", async () => {
    const http = mockFetch();
    const under = await noAccountForm(Math.ceil(cap * 0.8) - 1);
    const account = await createUser();
    const claimed = await noAccountForm(cap, { userId: account.id });
    const pending = await noAccountForm(cap, { status: "pending_confirmation" });
    const oldMonth = await noAccountForm(0);
    await db().insert(usageDaily).values({ scope: "form", scopeId: oldMonth.form.id, day: "2020-01-01", submissions: cap });

    await sendLimitWarnings(env);
    for (const { ownerEmail } of [under, claimed, pending, oldMonth]) {
      expect(http.emails().filter((e) => e.to[0] === ownerEmail)).toHaveLength(0);
    }
  });
});

const eqForm = (formId: string) => and(eq(usageDaily.scope, "form"), eq(usageDaily.scopeId, formId), eq(usageDaily.day, month));

describe("warning accounts before a form hits the monthly cap", () => {
  const accountCap = getLimits(env).submissionsPerFormPerMonth;

  async function accountForm(used: number, owner?: Awaited<ReturnType<typeof createUser>>) {
    const user = owner ?? (await createUser());
    const form = await createForm({ userId: user.id, name: `Signups ${used}`, status: "active" });
    await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: month, submissions: used });
    return { user, form };
  }

  it("emails the account once a month at 80%, naming every form past it, with what happens at the cap", async () => {
    const http = mockFetch();
    const { user, form } = await accountForm(Math.ceil(accountCap * 0.9));
    await accountForm(Math.ceil(accountCap * 0.8), user);

    expect(await sendAccountLimitWarnings(env)).toBeGreaterThanOrEqual(1);
    const [email, ...more] = http.emails().filter((e) => e.to[0] === user.email);
    expect(more).toHaveLength(0);
    expect(email.subject).toBe(`${form.name} is close to its monthly limit`);
    expect(email.text).toContain(`${form.name}: ${Math.ceil(accountCap * 0.9).toLocaleString("en-GB")} of ${accountCap.toLocaleString("en-GB")}`);
    expect(email.text).toContain(`Signups ${Math.ceil(accountCap * 0.8)}: `);
    expect(email.text).toContain("new submissions are turned away");
    expect(email.text).toContain(`/app/forms/${form.id}?folder=spam`);

    // Another form crossing the line the same month doesn't make a second email.
    await accountForm(accountCap, user);
    await sendAccountLimitWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === user.email)).toHaveLength(1);
  });

  it("stays quiet under 80%", async () => {
    const http = mockFetch();
    const { user } = await accountForm(Math.ceil(accountCap * 0.8) - 1);
    await sendAccountLimitWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === user.email)).toHaveLength(0);
  });
});

describe('"Need more?" in the monthly-limit emails', () => {
  const hosted = { ...env, APP_URL: "https://sendm8.com" } as Env;
  const QUESTIONS = [
    "Which would you want: automatic replies to your visitors, sendm8 branding removed, or higher limits? None of these exist yet, and everything that's free today stays free.",
    "Would you pay about $12 a month for it?",
  ];
  /** The operator's alerts go out after the emails: let them reach the mock before it's restored. */
  const alerted = (http: ReturnType<typeof mockFetch>, n: number) => waitFor(async () => (http.to("alerts.example.com").length >= n ? true : undefined));
  /** The one mailto: in an email's HTML, as a mail app reads it. */
  const mailto = (html: string) => {
    const links = [...html.matchAll(/href="(mailto:[^"]+)"/g)].map((m) => new URL(m[1]!.replaceAll("&amp;", "&").replaceAll("&#39;", "'")));
    expect(links).toHaveLength(1);
    return links[0]!;
  };

  it("asks an owner without an account, at 80% and at the cap, with a link that needs no sign-in", async () => {
    const http = mockFetch();
    const { form, ownerEmail } = await noAccountForm(Math.ceil(cap * 0.8));
    await sendLimitWarnings(hosted);
    await db().update(usageDaily).set({ submissions: cap }).where(eqForm(form.id));
    await sendLimitWarnings(hosted);
    await alerted(http, 2);

    const sent = http.emails().filter((e) => e.to[0] === ownerEmail);
    expect(sent).toHaveLength(2);
    for (const email of sent) {
      const url = mailto(email.html);
      expect(url.pathname).toBe("hello@sendm8.com");
      expect(url.searchParams.get("subject")).toBe("Need more from sendm8");
      expect(url.searchParams.get("body")!.split(/\r\n/).filter(Boolean)).toEqual(QUESTIONS);
      expect(email.text).toContain("Need more? Tell us which extras you'd want, and whether you'd pay about $12 a month: hello@sendm8.com");
    }
  });

  it("asks an account the same", async () => {
    const http = mockFetch();
    const user = await createUser();
    const form = await createForm({ userId: user.id, status: "active" });
    await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: month, submissions: getLimits(env).submissionsPerFormPerMonth });
    await sendAccountLimitWarnings(hosted);
    const [email] = http.emails().filter((e) => e.to[0] === user.email);
    expect(mailto(email.html).pathname).toBe("hello@sendm8.com");
    expect(email.text).toContain("Need more? ");
  });

  it("isn't in a self-hosted copy's emails, so its users never write to sendm8.com", async () => {
    const http = mockFetch();
    const { ownerEmail } = await noAccountForm(cap);
    const user = await createUser();
    const form = await createForm({ userId: user.id, status: "active" });
    await db().insert(usageDaily).values({ scope: "form", scopeId: form.id, day: month, submissions: getLimits(env).submissionsPerFormPerMonth });
    await sendLimitWarnings(env);
    await sendAccountLimitWarnings(env);
    await alerted(http, 1);
    const sent = http.emails().filter((e) => [ownerEmail, user.email].includes(e.to[0]));
    expect(sent).toHaveLength(2);
    for (const email of sent) expect(`${email.html}${email.text}`).not.toMatch(/mailto:|hello@sendm8\.com|Need more\?/);

    for (const url of ["https://forms.example.com", "https://sendm8.com.evil.test", "http://localhost:8787", ""]) expect(needMoreAddress(url), url).toBeNull();
  });

  it("fits a mailto: link in every language", () => {
    for (const locale of LOCALES) {
      const t = messagesFor(locale).email.needMore;
      const url = new URL(needMoreLink("hello@sendm8.com", t));
      expect(url.searchParams.get("subject"), locale).toBe(t.subject);
      expect(url.searchParams.get("body"), locale).toContain(t.need);
      expect(url.searchParams.get("body"), locale).toContain(t.pay);
      // Outlook on Windows cuts a longer link short.
      expect(url.href.length, locale).toBeLessThan(2000);
    }
  });
});

describe("warning owners before file storage is full", () => {
  const limits = getLimits(env);

  it("emails an account once a month past 80% of its storage", async () => {
    const http = mockFetch();
    const user = await createUser();
    await db().insert(storageUsage).values({ scope: "user", scopeId: user.id, bytes: Math.ceil(limits.storagePerUserBytes * 0.85) });

    await sendStorageWarnings(env);
    const sent = http.emails().filter((e) => e.to[0] === user.email);
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe("Your sendm8 file storage: 212.5 MB of 250 MB used");
    expect(sent[0].text).toContain("the files sent with them aren't kept");
    expect(sent[0].text).toContain("https://sendm8.test/app");

    await sendStorageWarnings(env);
    expect(http.emails().filter((e) => e.to[0] === user.email)).toHaveLength(1);
  });

  it("emails a no-account form's owner, offering the account's room, but not for a form since claimed", async () => {
    const http = mockFetch();
    const ownerEmail = owner();
    const form = await createForm({ userId: null, ownerEmail, status: "active" });
    await db().insert(storageUsage).values({ scope: "form", scopeId: form.id, bytes: limits.storagePerUnclaimedFormBytes });
    const claimed = await createForm({ userId: (await createUser()).id, ownerEmail: owner(), status: "active" });
    await db().insert(storageUsage).values({ scope: "form", scopeId: claimed.id, bytes: limits.storagePerUnclaimedFormBytes });

    await sendStorageWarnings(env);
    const [email] = http.emails().filter((e) => e.to[0] === ownerEmail);
    expect(email.text).toContain(`Sign in with ${ownerEmail}, free, and new files count toward an account's 250 MB`);
    expect(email.text).toContain("/app/sign-in");
    expect(http.emails().filter((e) => e.to[0] === claimed.ownerEmail)).toHaveLength(0);
  });
});

describe("a digest carrying the day's instant-email overflow", () => {
  it("says why the messages came in a digest, and what lifts the cap", async () => {
    const http = mockFetch();
    const user = await createUser();
    const form = await createForm({ userId: user.id, status: "active" });
    const address = await addAddress(user.id, `${user.id}@inbox.test`);
    await addEmailChannel(form.id, address.id, address.email);
    const perDay = getLimits(env).instantEmailsPerUserPerDay;
    await db().insert(usageDaily).values({ scope: "user_email", scopeId: user.id, day: dayKey(Date.now()), emails: perDay });

    const { id } = await (await postJson(form.id, { message: "one too many" })).json<{ id: string }>();
    const row = await waitFor(async () => {
      const r = await getSubmission(id);
      return r?.digestAt ? r : undefined;
    });
    await sendDueDigests(env, row.digestAt! + 1);
    const digest = http.emails().find((e) => e.to[0] === address.email);
    expect(digest.text).toContain(`Why a digest? You reached ${perDay} instant emails in a day`);
    expect(digest.text).toContain("Your own Resend key lifts the limit");
  });

  it("says nothing of the sort in a digest the owner chose", async () => {
    const http = mockFetch();
    const user = await createUser();
    const form = await createForm({ userId: user.id, status: "active", settings: { notifyMode: "digest" } });
    const address = await addAddress(user.id, `${user.id}@inbox.test`);
    await addEmailChannel(form.id, address.id, address.email);
    const { id } = await (await postJson(form.id, { message: "daily please" })).json<{ id: string }>();
    const row = await waitFor(async () => {
      const r = await getSubmission(id);
      return r?.digestAt ? r : undefined;
    });
    await sendDueDigests(env, row.digestAt! + 1);
    expect(http.emails().find((e) => e.to[0] === address.email).text).not.toContain("Why a digest?");
  });
});
