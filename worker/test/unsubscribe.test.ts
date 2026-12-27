import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { channels, emailAddresses, forms, usageDaily } from "../src/db/schema";
import { sha256Hex } from "../src/lib/crypto";
import { newId } from "../src/lib/ids";
import { formEmailsUrl, readUnsubscribeToken, unsubscribeUrl } from "../src/lib/unsubscribe-link";
import { sendDueDigests } from "../src/pipeline/digest";
import { sendOwnerConfirmation } from "../src/pipeline/zero-signup";
import { addAddress, addChannel, addEmailChannel, createForm, createUser, db, DISCORD_URL, getSubmission, listSubmissions, mockFetch, postJson, waitFor } from "./helpers";

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** An account form that emails a verified address, and posts to Discord. */
async function setup(settings = {}) {
  const owner = await createUser();
  const form = await createForm({ userId: owner.id, settings });
  const address = await addAddress(owner.id, `${owner.id}@inbox.test`);
  const channel = await addEmailChannel(form.id, address.id, address.email);
  await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
  return { owner, form, address, channel };
}

async function submitAndSettle(formId: string, body: Record<string, string> = { message: "hi" }) {
  const { id } = await (await postJson(formId, body)).json<{ id: string }>();
  return waitFor(async () => {
    const row = await getSubmission(id);
    return row?.deliveries.length ? row : undefined;
  });
}

/** What a mail client does when you press its Unsubscribe button (RFC 8058): no cookies, no Origin. */
const oneClick = (url: string) =>
  SELF.fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });

const unsubscribeLink = (email: { headers?: Record<string, string> }) => email.headers?.["List-Unsubscribe"]?.slice(1, -1);

describe("unsubscribe links", () => {
  it("are signed for one kind and one address", async () => {
    const url = await unsubscribeUrl(env, "notifications", "01abc");
    const token = url.split("/unsubscribe/")[1]!;
    expect(await readUnsubscribeToken(env, token)).toEqual({ kind: "notifications", addressId: "01abc" });

    const [, id, signature] = token.split(".");
    expect(await readUnsubscribeToken(env, `confirmation.${id}.${signature}`)).toBeNull();
    expect(await readUnsubscribeToken(env, `notifications.01abd.${signature}`)).toBeNull();
    expect(await readUnsubscribeToken(env, `notifications.${id}.${signature!.replace(/^./, (c) => (c === "0" ? "1" : "0"))}`)).toBeNull();
    expect(await readUnsubscribeToken(env, `everything.${id}.${signature}`)).toBeNull();
    // A form link is signed for a channel, so an address link can't be turned into one.
    expect(await readUnsubscribeToken(env, `form.${id}.${signature}`)).toBeNull();
    expect(await readUnsubscribeToken(env, "notifications.01abc")).toBeNull();
    expect(await readUnsubscribeToken(env, `${token}.extra`)).toBeNull();
  });
});

describe("notification emails", () => {
  it("carry no unsubscribe header: one click in a mail client would stop every form's email", async () => {
    const http = mockFetch();
    const { form } = await setup();
    await submitAndSettle(form.id);
    // Its one header keeps visitors out of each other's threads (test/notification-email.test.ts).
    expect(Object.keys(http.emails()[0].headers)).toEqual(["X-Entity-Ref-ID"]);
  });

  it("stop on one click, with no session, and only the email: the message is kept and Discord still gets it", async () => {
    const http = mockFetch();
    const { form, channel, address } = await setup();
    const other = await createForm({ userId: form.userId });
    const otherChannel = await addEmailChannel(other.id, (await db().select().from(emailAddresses).where(eq(emailAddresses.userId, form.userId!)).get())!.id);
    await submitAndSettle(form.id);
    const link = await unsubscribeUrl(env, "notifications", address.id);

    const res = await oneClick(link);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("No more submission emails");
    // Every form's email to that address stops: it's the sender the reader is unsubscribing from.
    for (const id of [channel.id, otherChannel.id]) expect((await db().select().from(channels).where(eq(channels.id, id)).get())?.enabled).toBe(false);

    const row = await submitAndSettle(form.id, { message: "after" });
    expect(row.deliveries).toEqual([expect.objectContaining({ status: "sent" })]);
    expect(http.emails()).toHaveLength(1);
    expect(http.to("discord.com")).toHaveLength(2);
    // Doing it again is harmless.
    expect((await oneClick(link)).status).toBe(200);
  });

  it("only show a button when the link is opened, so a link scanner changes nothing", async () => {
    const http = mockFetch();
    const { form, channel, address } = await setup();
    await submitAndSettle(form.id);
    const link = await unsubscribeUrl(env, "notifications", address.id);

    const page = await SELF.fetch(link);
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain(address.email);
    expect(html).toContain(`<form method="POST" action="${new URL(link).pathname}"`);
    expect((await db().select().from(channels).where(eq(channels.id, channel.id)).get())?.enabled).toBe(true);
  });

  it("refuse an altered link", async () => {
    mockFetch();
    const { channel, address } = await setup();
    const forged = (await unsubscribeUrl(env, "notifications", address.id)).replace(/.$/, (c) => (c === "0" ? "1" : "0"));
    expect((await oneClick(forged)).status).toBe(400);
    expect((await SELF.fetch(forged)).status).toBe(400);
    expect((await db().select().from(channels).where(eq(channels.id, channel.id)).get())?.enabled).toBe(true);
  });
});

describe("digest emails", () => {
  it("carry no unsubscribe header either", async () => {
    const http = mockFetch();
    const { form, address } = await setup({ notifyMode: "digest" });
    const row = await submitAndSettle(form.id);
    await sendDueDigests(env, row.digestAt! + 1);
    expect(http.emails().find((e) => e.to[0] === address.email)?.headers).toBeUndefined();
  });

  it("stop one already queued for the digest too", async () => {
    const http = mockFetch();
    const { form, address, channel } = await setup({ notifyMode: "digest" });
    const row = await submitAndSettle(form.id);
    expect((await oneClick(await unsubscribeUrl(env, "notifications", address.id))).status).toBe(200);

    await sendDueDigests(env, row.digestAt! + 1);
    expect(http.emails().filter((e) => e.to[0] === address.email)).toHaveLength(0);
    expect((await getSubmission(row.id))?.deliveries.find((d) => d.channelId === channel.id)).toMatchObject({ status: "skipped", error: "channel_disabled" });
  });
});

describe("confirmation emails", () => {
  async function unconfirmed() {
    const email = `unsub-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
    const { id } = await (await postJson(email, { message: "Hello, is this the right address?" })).json<{ id: string }>();
    const form = (await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!;
    const address = (await db().select().from(emailAddresses).where(eq(emailAddresses.email, email)).get())!;
    return { email, id, form, address };
  }

  it("unsubscribe the way \"Not me\" does: the form stops and what waited is deleted", async () => {
    const http = mockFetch();
    const { email, form, address } = await unconfirmed();
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    const link = unsubscribeLink(sent)!;
    expect(link).toBe(await unsubscribeUrl(env, "confirmation", address.id));

    const page = await SELF.fetch(link);
    expect(await page.text()).toContain("Not me, stop it");
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())?.status).toBe("pending_confirmation");

    const res = await oneClick(link);
    expect(await res.text()).toContain("Waiting messages were deleted.");
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())).toMatchObject({ status: "disabled", flaggedReason: "declined_by_recipient" });
    expect(await listSubmissions(form.id)).toHaveLength(0);
  });

  it("stop the notification emails instead, once the address is confirmed, and keep the form and its messages", async () => {
    mockFetch();
    const { form, address } = await unconfirmed();
    await db().update(emailAddresses).set({ verifiedAt: Date.now() }).where(eq(emailAddresses.id, address.id));
    await db().update(forms).set({ status: "active" }).where(eq(forms.id, form.id));
    const channel = await addEmailChannel(form.id, address.id);
    const link = await unsubscribeUrl(env, "confirmation", address.id);

    expect(await (await SELF.fetch(link)).text()).toContain("Stop the emails");
    const res = await oneClick(link);
    expect(await res.text()).toContain("No more submission emails");
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())?.status).toBe("active");
    expect(await listSubmissions(form.id)).toHaveLength(1);
    expect((await db().select().from(channels).where(eq(channels.id, channel.id)).get())?.enabled).toBe(false);
  });

  it("are sent with the headers by a later re-send too", async () => {
    const http = mockFetch();
    const email = `resend-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
    const form = await createForm({ userId: null, ownerEmail: email, status: "pending_confirmation", settings: {} });
    const id = newId();
    await db().insert(emailAddresses).values({ id, userId: null, email, tokenHash: await sha256Hex("old"), tokenSentAt: Date.now() - 2 * 86_400_000, createdAt: Date.now() });
    expect(await sendOwnerConfirmation(env, form, null)).toBe(true);
    expect(unsubscribeLink(http.emails()[0])).toBe(await unsubscribeUrl(env, "confirmation", id));
  });
});

describe("Stop emails for this form", () => {
  /** A confirmed no-account form that emails its owner, and posts to Discord. */
  async function noAccount() {
    const email = `pause-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
    const form = await createForm({ userId: null, ownerEmail: email, status: "active", name: "Bookings" });
    const address = { id: newId(), userId: null, email, verifiedAt: Date.now(), createdAt: Date.now() };
    await db().insert(emailAddresses).values(address);
    const channel = await addEmailChannel(form.id, address.id, email);
    const discord = await addChannel(form.id, "discord", { webhookUrl: DISCORD_URL });
    return { email, form, channel, discord };
  }

  const press = (url: string, emails?: "on" | "off") =>
    SELF.fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: emails ? `emails=${emails}` : "" });
  const enabled = async (id: string) => (await db().select().from(channels).where(eq(channels.id, id)).get())?.enabled;

  it("is a link in a no-account form's notifications, and not in an account holder's", async () => {
    const http = mockFetch();
    const { form, channel, email } = await noAccount();
    await submitAndSettle(form.id);
    const sent = http.emails().find((e) => e.to[0] === email);
    expect(sent.text).toContain(`Stop emails for this form: ${await formEmailsUrl(env, channel.id)}`);
    expect(await readUnsubscribeToken(env, (await formEmailsUrl(env, channel.id)).split("/unsubscribe/")[1]!)).toEqual({ kind: "form", channelId: channel.id });

    const account = await setup();
    await submitAndSettle(account.form.id);
    expect(http.emails().find((e) => e.to[0] === account.address.email).text).not.toContain("Stop emails for this form");
  });

  it("asks first, so opening the link changes nothing", async () => {
    mockFetch();
    const { channel } = await noAccount();
    const url = await formEmailsUrl(env, channel.id);
    const html = await (await SELF.fetch(url)).text();
    expect(html).toContain("Stop emails for Bookings?");
    expect(html).toContain('name="emails" value="off"');
    expect(await enabled(channel.id)).toBe(true);
  });

  it("turns off only that form's emails, keeps its messages, and the same link turns them back on", async () => {
    const http = mockFetch();
    const { form, channel, discord, email } = await noAccount();
    const url = await formEmailsUrl(env, channel.id);

    const off = await (await press(url, "off")).text();
    expect(off).toContain("Emails for Bookings are off.");
    expect(off).toContain("/app/sign-in");
    expect(off).toContain('name="emails" value="on"');
    expect(await enabled(channel.id)).toBe(false);
    expect(await enabled(discord.id)).toBe(true);

    await submitAndSettle(form.id, { message: "while off" });
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(0);
    expect(await listSubmissions(form.id)).toHaveLength(1);

    const on = await (await press(url, "on")).text();
    expect(on).toContain("Emails for Bookings are back on.");
    expect(await enabled(channel.id)).toBe(true);
    await submitAndSettle(form.id, { message: "back on" });
    expect(http.emails().filter((e) => e.to[0] === email)).toHaveLength(1);
  });

  it("sends a form in an account to its settings instead, and changes nothing", async () => {
    mockFetch();
    const { form, channel } = await noAccount();
    const owner = await createUser();
    await db().update(forms).set({ userId: owner.id }).where(eq(forms.id, form.id));
    const url = await formEmailsUrl(env, channel.id);
    const html = await (await press(url, "off")).text();
    expect(html).toContain("This form is in an account now.");
    expect(html).toContain(`/app/forms/${form.id}/settings#notifications`);
    expect(await enabled(channel.id)).toBe(true);
  });
});
