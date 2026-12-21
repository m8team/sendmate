/**
 * An address has one form (`/f/you@…`) and one list (`/l/you@…`). Each is confirmed on its own: an owner who
 * confirmed one, and never signed in, is asked again when the other opens under the same address, and
 * "Not me" to that second one leaves the first as it was.
 */
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { channels, emailAddresses, forms, subscribers } from "../src/db/schema";
import { unsubscribeUrl } from "../src/lib/unsubscribe-link";
import { VERIFICATION_TTL_MS } from "../src/email/verification";
import { db, listSubmissions, mockFetch, postJson, randomIp, waitFor } from "./helpers";

afterEach(() => {
  vi.unstubAllGlobals();
});

let counter = 0;
const unique = (domain: string) => `person${Date.now()}${counter++}@${domain}`;

const signUp = (list: string, body: unknown, headers: Record<string, string> = {}) =>
  SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", "cf-connecting-ip": randomIp(), referer: "https://launch.dev/", ...headers },
    body: JSON.stringify(body),
  });

const answer = (token: string, action: "confirm" | "decline") =>
  SELF.fetch(`https://sendm8.test/confirm/${token}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ action }),
  });

const endpoint = (owner: string, kind: "form" | "list") => db().select().from(forms).where(and(eq(forms.ownerEmail, owner), eq(forms.kind, kind))).get();
const addressOf = (owner: string) => db().select().from(emailAddresses).where(eq(emailAddresses.email, owner)).get();
const tokenIn = (text: string) => text.match(/\/confirm\/([\w-]+)/)![1]!;

type Http = ReturnType<typeof mockFetch>;
const emailsTo = (http: Http, owner: string) => http.emails().filter((e) => e.to[0] === owner);

/** A no-account form its owner has confirmed, with one delivered message. */
async function confirmedForm(http: Http, owner: string) {
  await postJson(owner, { email: "sam@visitor.dev", message: "A question about the launch" }, { referer: "https://launch.dev/contact" });
  const first = await waitFor(async () => emailsTo(http, owner).find((e) => /\/confirm\//.test(e.text)));
  expect((await answer(tokenIn(first.text), "confirm")).status).toBe(200);
  // Confirming hands the waiting message's delivery to waitUntil: wait for it, so it isn't counted as a later email.
  await waitFor(async () => emailsTo(http, owner).find((e) => !/\/confirm\//.test(e.text) && e.text.includes("A question about the launch")));
  const form = (await endpoint(owner, "form"))!;
  expect(form.status).toBe("active");
  return form;
}

/** A no-account list its owner has confirmed, with one person on it. */
async function confirmedList(http: Http, owner: string) {
  await signUp(owner, { email: unique("people.dev") });
  const first = await waitFor(async () => emailsTo(http, owner).find((e) => /\/confirm\//.test(e.text)));
  expect((await answer(tokenIn(first.text), "confirm")).status).toBe(200);
  const list = (await endpoint(owner, "list"))!;
  expect(list.status).toBe("active");
  return list;
}

describe("a list opened under an address already confirmed for its form", () => {
  it("emails the owner a confirmation of its own, and goes live when they confirm it", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const form = await confirmedForm(http, owner);
    const verifiedAt = (await addressOf(owner))!.verifiedAt;
    const before = emailsTo(http, owner).length;

    const res = await signUp(owner, { email: unique("people.dev") });
    expect(await res.json()).toMatchObject({ ok: true, position: 1, pending: "confirmation" });
    const list = (await endpoint(owner, "list"))!;
    expect(list.status).toBe("pending_confirmation");

    const asked = await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));
    expect(asked.subject).toBe("Confirm your sign-up list on launch.dev");
    const token = tokenIn(asked.text);
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text()).toContain("Is this list yours?");

    expect(await (await answer(token, "confirm")).text()).toContain("Your list is live.");
    expect((await endpoint(owner, "list"))!.status).toBe("active");
    expect((await endpoint(owner, "form"))!.status).toBe("active");
    // The date they first confirmed the address stays.
    expect((await addressOf(owner))!.verifiedAt).toBe(verifiedAt);
    // A list gets no email channel; the form keeps the one it had.
    expect(await db().select().from(channels).where(eq(channels.formId, list.id)).all()).toEqual([]);
    expect((await db().select().from(channels).where(eq(channels.formId, form.id)).all()).map((c) => c.enabled)).toEqual([true]);
    expect(await (await signUp(owner, { email: unique("people.dev") })).json()).toEqual({ ok: true, position: 2, count: 2 });
  });

  it("stops only the list when the owner says Not me, and their form carries on", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const form = await confirmedForm(http, owner);
    const before = emailsTo(http, owner).length;
    await signUp(owner, { email: unique("people.dev") });
    const asked = await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));

    const page = await (await answer(tokenIn(asked.text), "decline")).text();
    expect(page).toContain("That sign-up list is stopped");
    const list = (await endpoint(owner, "list"))!;
    expect(list).toMatchObject({ status: "disabled", subscriberCount: 0 });
    expect(await db().select().from(subscribers).where(eq(subscribers.listId, list.id)).all()).toEqual([]);

    // The form they confirmed: still live, its message kept, and the next one still reaches them.
    expect((await endpoint(owner, "form"))!).toMatchObject({ status: "active", flaggedReason: null });
    expect((await listSubmissions(form.id)).length).toBe(1);
    const sent = emailsTo(http, owner).length;
    expect((await postJson(owner, { email: "ana@visitor.dev", message: "Is the launch still on for Friday?" }, { referer: "https://launch.dev/contact" })).status).toBe(200);
    const next = await waitFor(async () => emailsTo(http, owner)[sent]);
    expect(next.text).toContain("Is the launch still on for Friday?");
    // Nobody can open the list again from outside, and the owner isn't asked again.
    expect((await signUp(owner, { email: unique("people.dev") })).status).toBe(410);
  });

  it("treats the confirmation email's unsubscribe link as Not me to the list, however often it's pressed", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const form = await confirmedForm(http, owner);
    const before = emailsTo(http, owner).length;
    await signUp(owner, { email: unique("people.dev") });
    await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));

    const url = await unsubscribeUrl(env, "confirmation", (await addressOf(owner))!.id);
    expect(await (await SELF.fetch(url)).text()).toContain("Stop this list?");
    const oneClick = () => SELF.fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
    expect(await (await oneClick()).text()).toContain("That sign-up list is stopped");
    // A second press (mail clients repeat it) must not go on to turn off the form's emails.
    expect(await (await oneClick()).text()).toContain("That sign-up list is stopped");

    expect((await endpoint(owner, "list"))!.status).toBe("disabled");
    expect((await endpoint(owner, "form"))!.status).toBe("active");
    expect((await db().select().from(channels).where(eq(channels.formId, form.id)).all()).map((c) => c.enabled)).toEqual([true]);
    expect((await listSubmissions(form.id)).length).toBe(1);
  });

  it("offers a fresh link when the list's confirmation link has expired", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    await confirmedForm(http, owner);
    const before = emailsTo(http, owner).length;
    await signUp(owner, { email: unique("people.dev") });
    const asked = await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));
    const token = tokenIn(asked.text);
    await db()
      .update(emailAddresses)
      .set({ tokenSentAt: Date.now() - VERIFICATION_TTL_MS - 60_000 })
      .where(eq(emailAddresses.email, owner));

    const page = await SELF.fetch(`https://sendm8.test/confirm/${token}`);
    expect(page.status).toBe(400);
    expect(await page.text()).toContain(`/confirm/${token}/resend`);
  });
});

describe("a form opened under an address already confirmed for its list", () => {
  it("holds its messages until the owner confirms the form too, then delivers them", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const list = await confirmedList(http, owner);
    const before = emailsTo(http, owner).length;

    const res = await postJson(owner, { email: "sam@visitor.dev", message: "Do you ship to Portugal?" }, { referer: "https://launch.dev/contact" });
    expect(await res.json()).toMatchObject({ ok: true, pending: "confirmation" });
    const form = (await endpoint(owner, "form"))!;
    expect(form.status).toBe("pending_confirmation");

    const asked = await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));
    // The message itself isn't sent to an address that hasn't said yes to the form.
    expect(emailsTo(http, owner).slice(before).some((e) => e.text.includes("Do you ship to Portugal?"))).toBe(false);
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${tokenIn(asked.text)}`)).text()).toContain("Deliver these to you?");

    await answer(tokenIn(asked.text), "confirm");
    expect((await endpoint(owner, "form"))!.status).toBe("active");
    const delivered = await waitFor(async () => emailsTo(http, owner).find((e) => e.text.includes("Do you ship to Portugal?")));
    expect(delivered.to).toEqual([owner]);
    // The list is as it was.
    expect((await endpoint(owner, "list"))!).toMatchObject({ status: "active", subscriberCount: list.subscriberCount });
  });

  it("stops only the form when the owner says Not me, and keeps the list and everyone on it", async () => {
    const http = mockFetch();
    const owner = unique("owner.dev");
    const list = await confirmedList(http, owner);
    const before = emailsTo(http, owner).length;
    await postJson(owner, { email: "sam@visitor.dev", message: "Do you ship to Portugal?" }, { referer: "https://launch.dev/contact" });
    const asked = await waitFor(async () => emailsTo(http, owner).slice(before).find((e) => /\/confirm\//.test(e.text)));

    expect(await (await answer(tokenIn(asked.text), "decline")).text()).toContain("That form can&#39;t send anything");
    const form = (await endpoint(owner, "form"))!;
    expect(form.status).toBe("disabled");
    expect(await listSubmissions(form.id)).toEqual([]);

    expect((await endpoint(owner, "list"))!).toMatchObject({ status: "active", subscriberCount: 1 });
    expect(await db().select().from(subscribers).where(eq(subscribers.listId, list.id)).all()).toHaveLength(1);
    expect(await (await signUp(owner, { email: unique("people.dev") })).json()).toEqual({ ok: true, position: 2, count: 2 });
  });
});
