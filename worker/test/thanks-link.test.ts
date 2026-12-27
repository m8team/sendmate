import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { and, eq, isNull } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLimits } from "../src/config";
import { emailAddresses, emailSuppressions, usageDaily } from "../src/db/schema";
import { dayKey } from "../src/lib/time";
import { createForm, db, mockFetch, postForm, randomIp, waitFor } from "./helpers";

/**
 * What the default thank-you page is told about a form or list that waits for its owner: `pending=1`, and
 * `link` only when a confirmation email went or is going, since the page then says so.
 */
let counter = 0;
const newOwner = () => `owner${counter++}@thanks-link.dev`;
const PAGE = { referer: "https://bakery-bristol.co.uk/contact" };

const signUp = (list: string, email: string) =>
  SELF.fetch(`https://sendm8.test/l/${list}`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "text/html,application/xhtml+xml", "cf-connecting-ip": randomIp(), ...PAGE },
    body: new URLSearchParams({ email }),
  });

/** The thank-you page's query, checked never to carry the owner's address. */
function thanks(res: Response, owner: string) {
  expect(res.status).toBe(303);
  const url = new URL(res.headers.get("location")!);
  expect(url.pathname).toBe("/thanks");
  expect(decodeURIComponent(url.search)).not.toContain(owner.split("@")[0]);
  return Object.fromEntries(url.searchParams);
}
const post = async (owner: string) => thanks(await postForm(owner, { message: "Are you open on Sunday?" }, PAGE), owner);
const refused = (status: number) => mockFetch((r) => (r.url === "https://api.resend.com/emails" ? Response.json({ name: "application_error", message: "x" }, { status }) : undefined));
const refusals = (owner: string) =>
  waitFor(async () => {
    const row = await db().select().from(emailAddresses).where(and(eq(emailAddresses.email, owner), isNull(emailAddresses.userId))).get();
    const counted = await db().select().from(usageDaily).where(eq(usageDaily.scope, "confirm_refused")).all();
    return row && row.tokenSentAt === null && counted.length > 0;
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the thank-you page of a form that waits for its owner", () => {
  it("says a link is on its way on the first message, and that it went on the next", async () => {
    const http = mockFetch();
    const owner = newOwner();
    expect(await post(owner)).toMatchObject({ pending: "1", link: "sending" });
    await waitFor(async () => http.emails().some((e) => e.to[0] === owner));
    expect(await post(owner)).toMatchObject({ pending: "1", link: "sent" });
    expect(http.emails().filter((e) => e.to[0] === owner)).toHaveLength(1);
  });

  it("does the same for a list", async () => {
    const http = mockFetch();
    const owner = newOwner();
    expect(thanks(await signUp(owner, "fan@people.dev"), owner)).toMatchObject({ list: "1", n: "1", pending: "1", link: "sending" });
    await waitFor(async () => http.emails().some((e) => e.to[0] === owner));
    expect(thanks(await signUp(owner, "fan2@people.dev"), owner)).toMatchObject({ list: "1", n: "2", pending: "1", link: "sent" });
  });

  it("claims no email when the inbox has had today's", async () => {
    mockFetch();
    const owner = newOwner();
    await db().insert(usageDaily).values({ scope: "confirm_inbox", scopeId: owner, day: dayKey(Date.now()), emails: getLimits(env).confirmationEmailsPerInboxPerDay });
    const query = await post(owner);
    expect(query.pending).toBe("1");
    expect(query.link).toBeUndefined();
  });

  it("claims no email to an address we've stopped writing to", async () => {
    mockFetch();
    const owner = newOwner();
    await db().insert(emailSuppressions).values({ email: owner, reason: "complaint", createdAt: Date.now() });
    const query = await post(owner);
    expect(query.pending).toBe("1");
    expect(query.link).toBeUndefined();
  });

  it("claims no email once our provider has refused it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    refused(503);
    const owner = newOwner();
    await post(owner);
    await refusals(owner);
    const query = await post(owner);
    expect(query.pending).toBe("1");
    expect(query.link).toBeUndefined();
  });

  it("says nothing of it for a confirmed form or list", async () => {
    mockFetch();
    const form = await createForm();
    const list = await createForm({ kind: "list" });
    for (const res of [await postForm(form.id, { message: "hi" }, PAGE), await signUp(list.id, "fan@people.dev")]) {
      const query = thanks(res, "nobody@x");
      expect(query.pending).toBeUndefined();
      expect(query.link).toBeUndefined();
    }
  });
});
