import { afterEach, describe, expect, it, vi } from "vitest";
import { api, createUser, mockFetch, postJson, signIn } from "./helpers";
import { claimFormsForAddresses } from "../src/pipeline/zero-signup";
import { env } from "cloudflare:workers";

/** D1 refuses a LIKE pattern over 50 bytes, so nothing a person types or signs in with may become a longer one. */
describe("values longer than a LIKE pattern may be", () => {
  afterEach(() => vi.restoreAllMocks());
  const local = `${"a-very-long-mailbox-name".repeat(2)}${Date.now()}`;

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
