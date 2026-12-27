import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { emailAddresses, forms, subscribers } from "../src/db/schema";
import { codeAccount } from "../src/pipeline/code-account";
import { addAddress, api, createForm, createUser, db, listSubmissions, mockFetch, postJson, signIn, waitFor } from "./helpers";

afterEach(() => vi.restoreAllMocks());

type Http = ReturnType<typeof mockFetch>;
let counter = 0;
const unique = (domain = "verify-co.dev") => `owner${Date.now()}${counter++}@${domain}`;
const formFor = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
const emailsTo = (http: Http, to: string) => http.emails().filter((e) => e.to[0] === to);
const page = (token: string) => SELF.fetch(`https://sendm8.test/verify/${token}`);
const press = (token: string, fields: Record<string, string>) => SELF.fetch(`https://sendm8.test/verify/${token}`, { method: "POST", body: new URLSearchParams(fields) });
const shownOn = (html: string) => html.match(/name="shown" value="([^"]*)"/)?.[1] ?? "";
const me = async (userId: string) => api("/me", { headers: (await signIn(userId)).headers });

/** A no-account form its owner confirmed, holding one message. */
async function liveForm(http: Http, email = unique()) {
  await postJson(email, { message: "first private message" });
  const mail = await waitFor(async () => emailsTo(http, email).find((e) => /confirm\//.test(e.text)));
  await SELF.fetch(`https://sendm8.test/confirm/${mail.text.match(/confirm\/([\w-]+)/)![1]}`, { method: "POST", body: new URLSearchParams({ action: "confirm" }) });
  await waitFor(async () => emailsTo(http, email).find((e) => e.text.includes("first private message")));
  return { email, form: (await formFor(email))! };
}

/** An account adds the address, and the link that goes to it. */
async function added(http: Http, email: string, account: Parameters<typeof createUser>[0] = {}, body: object = {}) {
  const other = await createUser({ email: unique("elsewhere.dev"), ...account });
  const { headers } = await signIn(other.id);
  const res = await api<any>("/emails", { method: "POST", body: { email, ...body }, headers });
  expect(res.status).toBe(201);
  return { other, headers, ...linkIn(http, email) };
}

function linkIn(http: Http, email: string) {
  const mail = emailsTo(http, email).filter((e) => /verify\//.test(e.text)).at(-1);
  return { mail, token: mail.text.match(/verify\/([\w-]+)/)![1] as string };
}

describe("an address with forms of its own, added to someone's account", () => {
  it("names the account and what would move, in the email and on the page, and opening it changes nothing", async () => {
    const http = mockFetch();
    const { email, form } = await liveForm(http);
    const { other, mail, token } = await added(http, email, { name: "sendm8 Support" });
    for (const text of [mail.text, mail.html]) {
      expect(text).toContain(other.email);
      expect(text).toContain("1 form with 1 message");
      expect(text).toContain("read");
      expect(text).not.toContain("sendm8 Support");
    }

    for (let i = 0; i < 2; i++) {
      const res = await page(token);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain(`<strong>${other.email}</strong>`);
      expect(html).toContain("1 form with 1 message");
      expect(html).toContain("Just confirm my address");
      expect(html).toContain(`Confirm and move it to ${other.email}`);
      expect(html).not.toContain("sendm8 Support");
    }
    expect((await formFor(email))!.userId).toBeNull();
    const rows = await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).all();
    expect(rows.find((r) => r.userId === other.id)).toMatchObject({ verifiedAt: null, tokenHash: expect.any(String) });
    expect(form.status).toBe("active");
  });

  it("leaves the forms alone when only the address is confirmed, then and on every later visit", async () => {
    const http = mockFetch();
    const { email, form } = await liveForm(http);
    const { other, headers, token } = await added(http, email);
    const res = await press(token, { action: "confirm" });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("nothing moved");
    expect((await formFor(email))!.userId).toBeNull();

    // The other account's next sign-in, and a list and +tag form made after it.
    const tagged = email.replace("@", "+blog@");
    await postJson(tagged, { message: "later" });
    await createForm({ userId: null, ownerEmail: email, ownerInbox: email, kind: "list", status: "active" });
    for (let i = 0; i < 2; i++) await me(other.id);
    for (const f of await db().select().from(forms).where(eq(forms.ownerEmail, email)).all()) expect(f.userId).toBeNull();
    expect((await formFor(tagged))!.userId).toBeNull();
    expect((await api(`/forms/${form.id}/submissions`, { headers })).status).toBe(404);

    // The address does what was agreed to, and the form still delivers to its owner.
    const emails = (await api<any>("/emails", { headers })).body.data;
    expect(emails.find((e: any) => e.email === email).verified).toBe(true);
    await postJson(form.id, { message: "second message" });
    await waitFor(async () => emailsTo(http, email).find((e) => e.text.includes("second message")));
  }, 20_000);

  it("moves nothing for a press that names no choice, as a page from before would send", async () => {
    const http = mockFetch();
    const { email } = await liveForm(http);
    const { token } = await added(http, email);
    expect((await SELF.fetch(`https://sendm8.test/verify/${token}`, { method: "POST" })).status).toBe(200);
    expect((await formFor(email))!.userId).toBeNull();
  });

  it("moves the forms when that's chosen, with their messages and one address row", async () => {
    const http = mockFetch();
    const { email, form } = await liveForm(http);
    const { other, headers, token } = await added(http, email);
    const res = await press(token, { action: "move", shown: shownOn(await (await page(token)).text()) });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("1 form with 1 message");
    expect(html).toContain(`moved to the account <strong>${other.email}</strong>`);
    expect((await formFor(email))!.userId).toBe(other.id);
    expect(JSON.stringify((await api(`/forms/${form.id}/submissions`, { headers })).body)).toContain("first private message");
    expect((await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).all()).map((r) => r.userId)).toEqual([other.id]);
  });

  it("asks again when a form turned up after the page was opened, with the link still good", async () => {
    const http = mockFetch();
    const { email } = await liveForm(http);
    const { other, token } = await added(http, email);
    const shown = shownOn(await (await page(token)).text());
    const tagged = email.replace("@", "+new@");
    await postJson(tagged, { message: "just in" });

    const again = await press(token, { action: "move", shown });
    expect(again.status).toBe(409);
    const html = await again.text();
    expect(html).toContain("nothing has moved yet");
    expect(html).toContain("2 forms with 2 messages");
    expect((await formFor(email))!.userId).toBeNull();
    expect((await formFor(tagged))!.userId).toBeNull();

    expect((await press(token, { action: "move", shown: shownOn(html) })).status).toBe(200);
    expect((await formFor(email))!.userId).toBe(other.id);
    expect((await formFor(tagged))!.userId).toBe(other.id);
  });

  it("asks again when the page showed no forms at all, and confirming alone still moves none", async () => {
    const http = mockFetch();
    const email = unique();
    const { token } = await added(http, email);
    expect(shownOn(await (await page(token)).text())).toBe("");
    await postJson(email, { message: "just in" });
    expect((await press(token, { action: "move" })).status).toBe(409);
    expect((await press(token, { action: "confirm" })).status).toBe(200);
    expect(await formFor(email)).toMatchObject({ userId: null, status: "pending_confirmation" });
  });

  it("counts every spelling of a Gmail inbox, and lists by their sign-ups", async () => {
    const http = mockFetch();
    const name = `kim${Date.now()}${counter++}`;
    const inbox = `${name}@gmail.com`;
    await createForm({ userId: null, ownerEmail: `${name.slice(0, 2)}.${name.slice(2)}@gmail.com`, ownerInbox: inbox });
    const list = await createForm({ userId: null, ownerEmail: `${name}+news@gmail.com`, ownerInbox: inbox, kind: "list", subscriberCount: 12 });
    const { other, mail, token } = await added(http, `${name}+x@gmail.com`);
    expect(mail.text).toContain("1 form with no messages yet and 1 list with 12 sign-ups are already set up");
    await press(token, { action: "confirm" });
    await me(other.id);
    expect((await db().select().from(forms).where(eq(forms.id, list.id)).get())!.userId).toBeNull();
    expect(await db().select().from(forms).where(and(eq(forms.ownerInbox, inbox), eq(forms.userId, other.id))).all()).toEqual([]);
    expect(await db().select().from(subscribers).where(eq(subscribers.listId, list.id)).all()).toEqual([]);
  });

  it("doesn't count or move forms already in another account", async () => {
    const http = mockFetch();
    const owner = await createUser({ email: unique() });
    const form = await createForm({ userId: owner.id, ownerEmail: owner.email, ownerInbox: owner.email });
    const { mail, token } = await added(http, owner.email);
    expect(mail.text).not.toContain("already set up");
    expect((await press(token, { action: "move" })).status).toBe(200);
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())!.userId).toBe(owner.id);
  });
});

describe("the verify page", () => {
  it("keeps one button when there's nothing to move", async () => {
    const http = mockFetch();
    const { other, token } = await added(http, unique());
    const html = await (await page(token)).text();
    expect(html).toContain("Yep, that&#39;s me");
    expect(html).toContain(other.email);
    expect(html.match(/<button/g)).toHaveLength(1);
  });

  it("escapes the account's address, and says when nobody has checked it", async () => {
    const http = mockFetch();
    const { email } = await liveForm(http);
    const nasty = `"<img/src=x>&${counter++}"@elsewhere.dev`;
    const { mail, token } = await added(http, email, { email: nasty, emailVerified: false });
    const pages = [mail.html, await (await page(token)).text(), await (await press(token, { action: "move" })).text()];
    for (const html of [...pages, await (await press(token, { action: "confirm" })).text()]) {
      expect(html).not.toContain("<img/src");
      expect(html).toContain("&lt;img/src=x&gt;&amp;");
    }
    expect(mail.text).toContain("(we haven't checked that this address is theirs)");
    expect(pages[1]).toContain("(we haven&#39;t checked that this address is theirs)");
  });

  it("refuses links that are unknown, used, replaced or expired, and links for a removed address", async () => {
    const http = mockFetch();
    const refused = async (token: string) => {
      for (const res of [await page(token), await press(token, { action: "confirm" }), await press(token, { action: "move" })]) {
        expect(res.status).toBe(400);
        expect(await res.text()).toContain("gone stale");
      }
    };
    await refused("nope");

    const used = await liveForm(http);
    const first = await added(http, used.email);
    await press(first.token, { action: "confirm" });
    await refused(first.token);
    expect((await formFor(used.email))!.userId).toBeNull();

    const old = await liveForm(http);
    const second = await added(http, old.email);
    await db().update(emailAddresses).set({ tokenSentAt: Date.now() - 25 * 3_600_000 }).where(eq(emailAddresses.userId, second.other.id));
    await refused(second.token);
    const row = (await db().select().from(emailAddresses).where(eq(emailAddresses.userId, second.other.id)).get())!;
    await api(`/emails/${row.id}/resend`, { method: "POST", headers: second.headers });
    const fresh = linkIn(http, old.email);
    expect(fresh.mail.text).toContain("1 form with 1 message");
    await refused(second.token);
    expect((await page(fresh.token)).status).toBe(200);
    await api(`/emails/${row.id}`, { method: "DELETE", headers: second.headers });
    await refused(fresh.token);
    expect((await formFor(old.email))!.userId).toBeNull();
  }, 20_000);
});

describe("bringing the forms in as their owner", () => {
  it("claims them when the owner signs in with the address, even once it's verified on another account", async () => {
    const http = mockFetch();
    const { email } = await liveForm(http);
    const { other, token } = await added(http, email);
    await press(token, { action: "confirm" });
    // A code still reaches the owner: the form is theirs, not that account's.
    expect(await codeAccount(env, email)).toEqual({ kind: "new", email });
    const owner = await createUser({ email });
    await me(owner.id);
    expect((await formFor(email))!.userId).toBe(owner.id);
    await me(other.id);
    expect((await formFor(email))!.userId).toBe(owner.id);
  });

  it("sends a new link for forms made after the address was verified, when it's added again", async () => {
    const http = mockFetch();
    const account = await createUser({ email: unique("elsewhere.dev") });
    const { headers } = await signIn(account.id);
    const email = unique();
    await addAddress(account.id, email);
    const add = (moveForms?: boolean) => api<any>("/emails", { method: "POST", body: { email, moveForms }, headers });

    // Nothing to move: it's just an address they have.
    expect(await add(true)).toMatchObject({ status: 409, body: { error: { code: "email_exists" } } });
    await postJson(email, { message: "after verifying" });
    await me(account.id);
    expect((await formFor(email))!.userId).toBeNull();

    // Only where the dashboard offers to move forms, and not twice in a row.
    expect((await add()).body.error.code).toBe("email_exists");
    const sent = await add(true);
    expect(sent).toMatchObject({ status: 200, body: { data: { email, verified: true, verificationSentAt: expect.any(Number) } } });
    expect((await add(true)).body.error.code).toBe("resend_cooldown");

    const { token } = linkIn(http, email);
    await press(token, { action: "move", shown: shownOn(await (await page(token)).text()) });
    const form = (await formFor(email))!;
    expect(form).toMatchObject({ userId: account.id, status: "active" });
    expect(await listSubmissions(form.id)).toHaveLength(1);
    await waitFor(async () => emailsTo(http, email).find((e) => e.text.includes("after verifying")));
  }, 20_000);
});
