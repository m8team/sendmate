import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { BUILT_WITH_HOSTS, builtWith, builtWithUrl, type AdminSourcesDto } from "@sendm8/shared";
import { emailAddresses, submissions, subscribers, user, userSettings } from "../src/db/schema";
import { inboxKey } from "../src/lib/email-address";
import { newId } from "../src/lib/ids";
import { api, createForm, createUser, db, signIn } from "./helpers";

/** "Built with", from the page hosts forms are used from (packages/shared/src/built-with.ts, routes/api/admin-sources.ts). */

describe("built with, by page host", () => {
  it("names a tool only for its own suffix, on whole labels", () => {
    expect(builtWith("joinmyclub.lovable.app")).toEqual({ tool: "Lovable", likely: false });
    expect(builtWith("id-preview--7231a3b8.lovable.app")).toEqual({ tool: "Lovable", likely: false });
    expect(builtWith("LOVABLE.APP.")).toEqual({ tool: "Lovable", likely: false });
    expect(builtWith("notlovable.app")).toBeNull();
    expect(builtWith("lovable.app.example.com")).toBeNull();
    expect(builtWith("b467319c-fc63-4340-a584-1132d8d46fd8.metaaivm.com")).toEqual({ tool: "Muse", likely: true });
    expect(builtWith("tom-shop-sites-kyj3g1.freebuff.site")).toEqual({ tool: "Freebuff", likely: false });
    expect(builtWith("svbz-dryer-3d.app.workbuddy.host")).toEqual({ tool: "WorkBuddy", likely: false });
    expect(builtWith("winter-maple-spring-gem.grok.me")).toEqual({ tool: "Grok", likely: false });
    expect(builtWith("x.picard.replit.dev")?.tool).toBe("Replit");
    expect(builtWith("vm-8ezb5e0vl419.vusercontent.net")?.tool).toBe("v0");
    // Muse's own app posts from muse.ai itself; a subdomain of it is something else.
    expect(builtWith("muse.ai")).toEqual({ tool: "Muse", likely: false });
    expect(builtWith("blog.muse.ai")).toBeNull();
  });

  it("leaves general hosting and custom domains out", () => {
    for (const host of ["shop.vercel.app", "studio-nine.netlify.app", "big-pile.pages.dev", "me.github.io", "film.web.app", "x.surge.sh", "acme-studio.io", "localhost", ""]) {
      expect(builtWith(host), host).toBeNull();
    }
    expect(builtWith(null)).toBeNull();
  });

  it("reads page addresses, and only http(s) ones", () => {
    expect(builtWithUrl("https://bodaiagency.freebuff.site/contact?x=1#top")?.tool).toBe("Freebuff");
    expect(builtWithUrl(" https://app.base44.app:8443/ ")?.tool).toBe("Base44");
    expect(builtWithUrl("javascript:alert(1)//lovable.app")).toBeNull();
    expect(builtWithUrl("not a url")).toBeNull();
    expect(builtWithUrl(null)).toBeNull();
  });

  it("is a short, clean table: lowercase suffixes, no dots at the ends, each once, each backed", () => {
    expect(BUILT_WITH_HOSTS.length).toBeLessThanOrEqual(20);
    expect(new Set(BUILT_WITH_HOSTS.map((h) => h.suffix)).size).toBe(BUILT_WITH_HOSTS.length);
    for (const h of BUILT_WITH_HOSTS) {
      expect(h.suffix).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
      expect(h.backedBy.length).toBeGreaterThan(5);
    }
  });
});

const meta = (referrer: string | null) => ({ ipHash: null, country: null, userAgent: null, referrer, special: {}, spamReasons: [] });

async function adminHeaders() {
  const existing = await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get();
  const boss = existing ?? (await createUser({ email: "boss@sendm8.test" }));
  return (await signIn(boss.id)).headers;
}

async function submit(formId: string, referrer: string | null, status: "ok" | "spam" | "held" = "ok") {
  await db().insert(submissions).values({ id: newId(), formId, data: {}, meta: meta(referrer), status, createdAt: Date.now() });
}

describe("GET /api/admin/sources", () => {
  it("gives accounts and no-account owners what they said and what their forms were built with", async () => {
    const headers = await adminHeaders();
    const owner = await createUser();
    await db().insert(userSettings).values({ userId: owner.id, heardFrom: "ai_builder", heardFromDetail: "Muse", heardFromAt: Date.now() });
    const a = await createForm({ userId: owner.id });
    const b = await createForm({ userId: owner.id });
    await submit(a.id, "https://4cede3c3-5927-4ffd-994f-76ff8df87eff.metaaivm.com/");
    await submit(a.id, "https://muse.ai/");
    await submit(a.id, "https://shop.vercel.app/");
    await submit(b.id, "https://b467319c.metaaivm.com/contact");
    await submit(b.id, null);
    // Spam can claim any page: it doesn't count.
    await submit(b.id, "https://fake.bolt.host/", "spam");
    const list = await createForm({ userId: owner.id, kind: "list" });
    await db().insert(subscribers).values({ id: newId(), listId: list.id, email: "p@people.test", inbox: "p@people.test", position: 1, source: "https://club.lovable.app/join", createdAt: Date.now() });

    const email = `nobody-${crypto.randomUUID().slice(0, 8)}@sources.test`;
    const loose = await createForm({ userId: null, ownerEmail: email, ownerInbox: inboxKey(email), status: "active" });
    await submit(loose.id, "https://tom-shop.freebuff.site/");
    await db().insert(emailAddresses).values({ id: newId(), userId: null, email, verifiedAt: Date.now(), createdAt: Date.now(), heardFrom: "ai_tool", heardFromDetail: "Freebuff", heardFromAt: Date.now() });
    const silent = await createUser();

    const res = await api<{ data: AdminSourcesDto }>(`/admin/sources?users=${owner.id},${silent.id}&owners=${encodeURIComponent(email.toUpperCase())}`, { headers });
    expect(res.status).toBe(200);
    expect(res.body.data.users[owner.id]).toEqual({
      heardFrom: "ai_builder",
      heardFromDetail: "Muse",
      builtWith: [
        // Seen on muse.ai itself too, so not just likely.
        { tool: "Muse", likely: false, forms: 2 },
        { tool: "Lovable", likely: false, forms: 1 },
      ],
    });
    expect(res.body.data.users[silent.id]).toEqual({ heardFrom: null, heardFromDetail: null, builtWith: [] });
    expect(res.body.data.owners[email]).toEqual({ heardFrom: "ai_tool", heardFromDetail: "Freebuff", builtWith: [{ tool: "Freebuff", likely: false, forms: 1 }] });
  });

  it("is the admin's only, and takes a page's worth at a time", async () => {
    const { headers } = await signIn();
    expect((await api("/admin/sources?users=x", { headers })).status).toBeGreaterThanOrEqual(403);
    const admin = await adminHeaders();
    const many = Array.from({ length: 101 }, (_, i) => `u${i}`).join(",");
    expect((await api(`/admin/sources?users=${many}`, { headers: admin })).status).toBe(422);
    expect((await api<{ data: AdminSourcesDto }>("/admin/sources", { headers: admin })).body.data).toEqual({ users: {}, owners: {} });
  });
});
