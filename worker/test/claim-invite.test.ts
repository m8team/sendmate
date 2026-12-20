import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { emailAddresses, forms, usageDaily } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { addEmailChannel, createForm, db, getSubmission, mockFetch, postJson, waitFor } from "./helpers";

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, "system_email"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const INVITE = "Looks like visitors have found your form.";

/** A confirmed no-account form that emails its owner. */
async function noAccount() {
  const email = `invite-${crypto.randomUUID().slice(0, 8)}@mail-host.dev`;
  const form = await createForm({ userId: null, ownerEmail: email, status: "active" });
  const address = { id: newId(), userId: null, email, verifiedAt: Date.now(), createdAt: Date.now() };
  await db().insert(emailAddresses).values(address);
  await addEmailChannel(form.id, address.id, email);
  return { form, email };
}

/** Posts from an IP address and returns the notification it produced. */
async function notifyFrom(http: ReturnType<typeof mockFetch>, formId: string, ip: string, message: string) {
  const { id } = await (await postJson(formId, { name: "Ana", message }, { "cf-connecting-ip": ip })).json<{ id: string }>();
  await waitFor(async () => (await getSubmission(id))?.deliveries.length);
  return http.emails().find((e) => e.text.includes(message));
}

describe("inviting a no-account owner to sign in", () => {
  it("waits for a message from someone other than whoever sent the first, shows it once, and records it", async () => {
    const http = mockFetch();
    const { form } = await noAccount();
    const limits = getLimits(env);

    const own = await notifyFrom(http, form.id, "10.9.0.1", "Testing my new form");
    const again = await notifyFrom(http, form.id, "10.9.0.1", "Testing it once more");
    for (const email of [own, again]) {
      expect(email.text).not.toContain(INVITE);
      expect(email.text).toContain("This form isn't in an account yet.");
    }

    const visitor = await notifyFrom(http, form.id, "10.9.0.2", "Do you deliver on Sundays?");
    expect(visitor.text).toContain(INVITE);
    expect(visitor.text).toContain(`${limits.submissionsPerFormPerMonth.toLocaleString("en-GB")} messages a month instead of ${limits.submissionsPerUnclaimedFormPerMonth}`);
    expect(visitor.text).not.toContain("This form isn't in an account yet.");
    expect(visitor.html).toContain(`<strong>${INVITE}</strong>`);
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())?.settings.claimInviteAt).toEqual(expect.any(Number));

    const next = await notifyFrom(http, form.id, "10.9.0.3", "And on Saturdays?");
    expect(next.text).not.toContain(INVITE);
    expect(next.text).toContain("This form isn't in an account yet.");
  });
});
