import { SELF } from "cloudflare:test";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forms, user } from "../src/db/schema";
import { newFormId } from "../src/lib/ids";
import { phishingLure } from "../src/pipeline/phishing-lure";
import { api, createForm, createUser, db, getSubmission, listSubmissions, mockFetch, postJson, signIn, waitFor } from "./helpers";

const reads = (message: string, special: Record<string, string> = {}) => phishingLure({ fields: { message }, special });

/** What was sent to a central bank's staff on 23 Dec 2026, with the bank's name and the link changed. */
const LURE =
  "Dear Customer,\n\nWe detected an unusual login attempt on your Example Internet Banking profile and have temporarily restricted online access.\n\n" +
  "To restore access, please verify your details here: https://tinyurl.example/2ab\n\nExample Bank Plc";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what reads as an account phishing lure", () => {
  it.each([
    ["the real one", LURE],
    ["mail provider", "Your mailbox is full and will stop receiving mail. Verify your account within 24 hours: https://mail.example/v"],
    ["password expiry", "Your password expires today. Update your password at www.example.com/keep"],
    ["wallet", "Suspicious activity found. Secure your wallet now https://wallet.example"],
    ["link without a scheme", "Your account has been suspended. Confirm your identity: bit.ly/2ab"],
    ["split with invisible characters", "Your acc\u200bount has been sus\u200bpended. Ver\u00adify your account: https://x.example"],
    ["a call to act on your locked account", "Your Example ID has been locked for security reasons. Click here: https://x.example"],
    ["a new sign-in", "We noticed a new sign-in to your account from Lagos. If this wasn't you, secure your account: https://x.example"],
    ["Spanish", "Hemos detectado una actividad inusual. Verifique su cuenta aquí: https://x.example"],
    ["Portuguese", "Sua conta foi bloqueada. Confirme seus dados: https://x.example"],
    ["French", "Votre compte a été suspendu. Vérifiez vos informations : https://x.example"],
    ["German", "Ihr Konto wurde gesperrt. Bitte bestätigen Sie Ihre Daten: https://x.example"],
    ["Italian", "Il suo conto è stato bloccato. Verifichi i suoi dati: https://x.example"],
    ["Indonesian", "Akun Anda telah diblokir. Verifikasi data Anda: https://x.example"],
    ["Swahili", "Akaunti yako imefungwa. Tafadhali thibitisha taarifa zako: https://x.example"],
  ])("%s", (_name, message) => {
    expect(reads(message)).toBe(true);
  });

  it("counts the subject line too", () => {
    expect(reads("Verify your account: https://x.example", { _subject: "Your account has been suspended" })).toBe(true);
  });

  it.each([
    ["a customer locked out of their own account", "Hi, my account is locked and I can't log in. Can you restore my access? Screenshot: https://i.example/1.png"],
    ["a customer who can't get in", "I can't sign in to your booking page, my access is blocked. Screenshot: https://i.example/2.png"],
    ["a member asking about the club's rules", "Is your class limited to members? I'd like to sign in on Tuesday, see https://club.example/tuesday"],
    ["trouble and no link", "We detected an unusual login attempt. Please verify your account."],
    ["a site's own security report", "Security alert: 5 blocked requests in the last hour. No customer names are included. Report it: https://www.ic3.gov/"],
    ["an app's test row", "Live alert verification for rankwise. The test row will be deleted. https://rankwise.example/"],
    ["an order to confirm", "New order #42. Confirm your payment details are right: https://shop.example/orders/42"],
    ["limited places", "Access is limited to 20 people. Book at https://class.example/book"],
    ["a sign-up code", "Use 063974 to verify your account. Don't share it. https://school.example"],
    ["an enquiry about security work", "We had a suspicious login on our WordPress site https://shop.example. How much do you charge to secure it?"],
  ])("leaves alone %s", (_name, message) => {
    expect(reads(message)).toBe(false);
  });

  it("stays quick on a long message built to make it backtrack", () => {
    const started = Date.now();
    expect(reads(`https://x.example ${"account verify your unusual ".repeat(5000)}`)).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe("a lure sent to an address nobody has confirmed", () => {
  const owner = () => `staff-${newFormId()}@bank-owner.dev`;
  const formOf = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
  const admin = async () => {
    const boss = (await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get()) ?? (await createUser({ email: "boss@sendm8.test" }));
    return (await signIn(boss.id)).headers;
  };
  const restore = async (id: string) => expect((await api(`/admin/forms/${id}/restore`, { method: "POST", headers: await admin() })).status).toBe(200);

  it("is held, and the address gets no email at all", async () => {
    const http = mockFetch();
    const email = owner();
    expect((await postJson(email, { name: "Example Bank", message: LURE })).status).toBe(200);
    const form = (await formOf(email))!;
    const [row] = await listSubmissions(form.id);
    expect(row).toMatchObject({ status: "held", retryAt: null });
    expect(row?.meta.spamReasons).toEqual(["phishing_lure"]);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails()).toHaveLength(0);
  });

  it("is held when the owner confirmed within the form's first day, and not on older or account forms", async () => {
    mockFetch();
    const day = 24 * 60 * 60 * 1000;
    const statusOn = async (overrides: Parameters<typeof createForm>[0]) => {
      const form = await createForm(overrides);
      await postJson(form.id, { message: LURE });
      return (await listSubmissions(form.id))[0]?.status;
    };
    expect(await statusOn({ userId: null, ownerEmail: owner(), createdAt: Date.now() - day / 2 })).toBe("held");
    expect(await statusOn({ userId: null, ownerEmail: owner(), createdAt: Date.now() - 2 * day })).toBe("ok");
    expect(await statusOn({ userId: null, ownerEmail: owner(), createdAt: Date.now() - 2 * day, status: "pending_confirmation" })).toBe("held");
    expect(await statusOn({ userId: (await signIn()).userId })).toBe("ok");
  });

  it("goes through once an admin lets it: the owner is asked to confirm, then gets it", async () => {
    const http = mockFetch();
    const email = owner();
    await postJson(email, { name: "Sam", message: LURE });
    const form = (await formOf(email))!;
    await restore(form.id);

    const confirm = (await waitFor(async () => http.emails().find((e) => JSON.stringify(e.to).includes(email)))) as { text: string };
    expect(confirm.text).not.toContain("tinyurl.example");
    const token = /\/confirm\/([\w-]+)/.exec(confirm.text)![1]!;
    const answered = await SELF.fetch(`https://sendm8.test/confirm/${token}`, { method: "POST", body: new URLSearchParams({ action: "confirm" }) });
    expect(answered.status).toBe(200);
    await waitFor(async () => http.emails().find((e) => (e as { text: string }).text.includes("tinyurl.example")));
  });

  it("is queued for delivery when let through on a form that's already live", async () => {
    mockFetch();
    const form = await createForm({ userId: null, ownerEmail: owner() });
    const { id } = await (await postJson(form.id, { message: LURE })).json<{ id: string }>();
    expect((await getSubmission(id))?.status).toBe("held");
    await restore(form.id);
    expect(await getSubmission(id)).toMatchObject({ status: "ok", retryAt: expect.any(Number) });
  });
});
