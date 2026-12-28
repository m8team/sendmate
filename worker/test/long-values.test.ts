import { afterEach, describe, expect, it, vi } from "vitest";
import { api, createForm, createUser, listSubmissions, mockFetch, postJson, signIn } from "./helpers";
import { isEmail } from "../src/pipeline/deliver";
import { claimFormsForAddresses } from "../src/pipeline/zero-signup";
import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";

/** D1 refuses a LIKE pattern over 50 bytes, so nothing a person types or signs in with may become a longer one. */
describe("values longer than a LIKE pattern may be", () => {
  afterEach(() => vi.restoreAllMocks());
  const local = `${"a-very-long-mailbox-name".repeat(2)}${String(Date.now()).slice(-8)}`;

  it("opens the dashboard for a long address, and brings its +tag forms in but no other domain's", async () => {
    mockFetch();
    const email = `${local}@long-corp.dev`;
    await postJson(`${local}+shop@long-corp.dev`, { message: "tagged" });
    await postJson(`${local}+shop@other-corp.dev`, { message: "someone else's" });
    const user = await createUser({ email, emailVerified: true });
    const { headers } = await signIn(user.id);
    expect((await api("/me", { headers })).status).toBe(200);
    const { results } = await env.DB.prepare("SELECT owner_email AS email FROM forms WHERE user_id = ?1").bind(user.id).all<{ email: string }>();
    expect(results.map((r) => r.email)).toEqual([`${local}+shop@long-corp.dev`]);
    expect((await claimFormsForAddresses(env, user.id, [email])).formIds).toEqual([]);
  });

  it("searches messages for a long phrase, whatever its case", async () => {
    mockFetch();
    const phrase = "Do you deliver a three-tier 100% rye_cake to Bristol on a Saturday morning in June?";
    const user = await createUser({ email: `s${Date.now()}@long-corp.dev`, emailVerified: true });
    const { headers } = await signIn(user.id);
    const form = (await api<{ data: { id: string } }>("/forms", { method: "POST", body: { name: "Search" }, headers })) as any;
    const id = (form.body ?? form).data.id as string;
    await postJson(id, { message: phrase });
    const find = async (q: string) => {
      const r = (await api<any>(`/forms/${id}/submissions?filter=all&q=${encodeURIComponent(q)}`, { headers })) as any;
      return [r.status, (r.body ?? r).data?.length];
    };
    expect(await find(phrase.toUpperCase())).toEqual([200, 1]);
    expect(await find("100% rye_cake")).toEqual([200, 1]);
    expect(await find("100x rye_cake")).toEqual([200, 0]);
  });
});

/** Resend refuses an email whose To or Reply-To has more than 64 characters before the @. */
describe("an address too long to email", () => {
  afterEach(() => vi.restoreAllMocks());
  const address = (n: number) => `${"n".repeat(n)}@long-corp.dev`;

  it("allows 64 characters before the @, not 65", () => {
    expect(isEmail(address(64))).toBe(true);
    expect(isEmail(address(65))).toBe(false);
  });

  it("makes no form or list for one, and sends nothing", async () => {
    const http = mockFetch();
    expect((await postJson(address(65), { message: "hi" })).status).toBe(404);
    const list = await SELF.fetch(`https://sendm8.test/l/${address(65)}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email: "fan@people.dev" }),
    });
    expect(list.status).toBe(404);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM forms WHERE owner_email = ?1").bind(address(65)).first("n")).toBe(0);
    expect(http.emails()).toHaveLength(0);
  });

  it("tells a visitor who typed one, rather than losing the owner's notification", async () => {
    mockFetch();
    const form = await createForm();
    const res = await postJson(form.id, { email: address(65), message: "hi" });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ errors: [{ field: "email", code: "invalid_email" }] });
    expect(await listSubmissions(form.id)).toHaveLength(0);
  });

  it("can't be added to an account or sent a sign-in code", async () => {
    const http = mockFetch();
    const user = await createUser({ email: `l${Date.now()}@long-corp.dev`, emailVerified: true });
    const { headers } = await signIn(user.id);
    expect((await api("/emails", { method: "POST", body: { email: address(65) }, headers })).status).toBe(422);
    const code = await SELF.fetch("https://sendm8.test/api/sign-in-code/send", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://sendm8.test" },
      body: JSON.stringify({ email: address(65) }),
    });
    expect(code.status).toBe(422);
    expect(http.emails()).toHaveLength(0);
  });
});
