import type { BlocklistEntryDto } from "@sendm8/shared";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forms } from "../src/db/schema";
import { claimedHosts, hostAndParents, normaliseSite, siteBlockKeys, siteCovers } from "../src/lib/site-block";
import { api, createForm, createUser, db, mockFetch, postForm, postJson, signIn } from "./helpers";

type Data<T> = { data: T };
type Err = { error: { code: string; message: string } };

let adminHeaders: Record<string, string> | undefined;
async function admin() {
  if (!adminHeaders) adminHeaders = (await signIn((await createUser({ email: "boss@sendm8.test" })).id)).headers;
  return adminHeaders;
}
const block = async (type: string, value: string) => api<Data<{ type: string; value: string }> & Err>("/admin/blocklist", { method: "POST", body: { type, value }, headers: await admin() });

afterEach(() => vi.restoreAllMocks());

describe("site block rules", () => {
  it("stores a bare hostname, whatever was pasted", () => {
    expect(normaliseSite("https://Shop.Example.com:8443/contact?x=1")).toBe("shop.example.com");
    expect(normaliseSite("*.example.com")).toBe("example.com");
    expect(normaliseSite("example.com.")).toBe("example.com");
    expect(normaliseSite("www.example.com")).toBe("www.example.com");
    for (const bad of ["", "localhost", "com", "foo.localhost", "not a host", "ftp://example.com", ".example.com"]) expect(normaliseSite(bad), bad).toBeNull();
  });

  it("covers the host and its subdomains, never look-alikes", () => {
    expect(hostAndParents("a.b.example.com")).toEqual(["a.b.example.com", "b.example.com", "example.com"]);
    expect(hostAndParents("example.com")).toEqual(["example.com"]);
    // However deep the host, the domains nearest the TLD (where a block usually sits) are always looked up.
    const deep = hostAndParents("a.b.c.d.e.f.g.h.i.j.k.example.com");
    expect(deep).toContain("example.com");
    expect(deep).toContain("k.example.com");
    expect(deep[0]).toBe("a.b.c.d.e.f.g.h.i.j.k.example.com");
    expect(siteCovers("example.com", "www.example.com")).toBe(true);
    expect(siteCovers("example.com", "badexample.com")).toBe(false);
    expect(siteCovers("example.com", "example.com.evil.net")).toBe(false);
    expect(siteCovers("www.example.com", "example.com")).toBe(false);
  });

  it("reads both Origin and Referer, ignoring an opaque origin", () => {
    const request = new Request("https://sendm8.test/f/x", { method: "POST", headers: { origin: "https://a.example.com", referer: "https://other.net/page" } });
    expect(claimedHosts(request)).toEqual(["a.example.com", "other.net"]);
    expect(siteBlockKeys(request)).toEqual(["a.example.com", "example.com", "other.net"]);
    expect(siteBlockKeys(new Request("https://sendm8.test/f/x", { method: "POST", headers: { origin: "null" } }))).toEqual([]);
  });
});

describe("blocking a site", () => {
  it("refuses submissions from the site and its subdomains, by Origin or Referer, with a clear error", async () => {
    const form = await createForm();
    const res = await block("site", "https://www.Blocked-Site.dev/landing");
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({ type: "site", value: "www.blocked-site.dev" });
    expect((await block("site", "blocked-site.dev")).status).toBe(201);

    for (const headers of <Record<string, string>[]>[{ origin: "https://blocked-site.dev" }, { referer: "https://shop.blocked-site.dev/contact" }, { origin: "https://fine.dev", referer: "https://blocked-site.dev/" }]) {
      const refused = await postJson(form.id, { message: "hi" }, headers);
      expect(refused.status, JSON.stringify(headers)).toBe(403);
      expect((await refused.json<Err>()).error).toEqual({ code: "site_blocked", message: "Submissions from this website have been blocked." });
    }
    // Look-alikes, other sites and scripts that send neither header still get through.
    expect((await postJson(form.id, { message: "hi" }, { origin: "https://notblocked-site.dev" })).status).toBe(200);
    // Wildcard DNS makes any depth of subdomain reachable, so depth doesn't get round a block.
    expect((await postJson(form.id, { message: "hi" }, { origin: "https://a.b.c.d.e.f.g.h.i.j.k.blocked-site.dev" })).status).toBe(403);
    expect((await postJson(form.id, { message: "hi" }, { referer: "https://blocked-site.dev.example.org/" })).status).toBe(200);
    expect((await postJson(form.id, { message: "hi" })).status).toBe(200);
    // A site named in `_site` is a site the submission claims to come from, like a Referer.
    expect((await postJson(form.id, { message: "hi", _site: "https://shop.blocked-site.dev/contact" })).status).toBe(403);
    expect((await postJson(form.id, { message: "hi", _site: "notblocked-site.dev" })).status).toBe(200);

    // Visitors read it in their language.
    const page = await postForm(form.id, { message: "hi" }, { referer: "https://blocked-site.dev/", "accept-language": "de" });
    expect(await page.text()).toContain("Einsendungen von dieser Website wurden blockiert.");

    const list = await api<Data<BlocklistEntryDto[]>>("/admin/blocklist", { headers: await admin() });
    expect(list.body.data.filter((e) => e.type === "site").map((e) => e.value)).toEqual(expect.arrayContaining(["blocked-site.dev", "www.blocked-site.dev"]));
    expect((await api("/admin/blocklist", { method: "DELETE", body: { type: "site", value: "blocked-site.dev" }, headers: await admin() })).status).toBe(204);
    expect((await postJson(form.id, { message: "hi" }, { origin: "https://blocked-site.dev" })).status).toBe(200);
  });

  it("stops a blocked site opening a new email endpoint", async () => {
    mockFetch();
    await block("site", "flood-site.dev");
    const owner = "victim+1@flood-owner.dev";
    const res = await postJson(owner, { message: "probe" }, { origin: "https://flood-site.dev" });
    expect(res.status).toBe(403);
    expect(await db().select().from(forms).where(eq(forms.ownerEmail, owner)).get()).toBeUndefined();
  });

  it("refuses values that aren't a website, and sendm8 itself", async () => {
    for (const value of ["localhost", "com", "sendm8.test", "https://sendm8.test/app"]) {
      const res = await block("site", value);
      expect(res.status, value).toBe(422);
      expect(res.body.error.code).toBe("invalid_site");
    }
  });
});

describe("blocking an email address", () => {
  it("covers its +tags as email endpoints, so one block stops a plus-alias flood", async () => {
    mockFetch();
    await block("email", "Target@Flooded-Inbox.dev");
    for (const owner of ["target@flooded-inbox.dev", "target+a1@flooded-inbox.dev", "Target+zz@flooded-inbox.dev"]) {
      const res = await postJson(owner, { message: "probe" });
      expect(res.status, owner).toBe(403);
      expect(await db().select().from(forms).where(eq(forms.ownerEmail, owner.toLowerCase())).get()).toBeUndefined();
    }
    // A different inbox on the same domain is fine; a tagged block doesn't cover the base address.
    expect((await postJson("other@flooded-inbox.dev", { message: "hello" })).status).toBe(200);
    // A Gmail inbox, as the console groups it, covers dotted and tagged spellings of it.
    await block("email", "floodtarget@gmail.com");
    for (const owner of ["flood.target+7@gmail.com", "f.l.o.o.d.target@googlemail.com"]) expect((await postJson(owner, { message: "probe" })).status, owner).toBe(403);
    // Typed with its dots, a Gmail address is stored as its inbox, so every spelling is blocked.
    const dotted = await block("email", "Kim.Lee@googlemail.com");
    expect(dotted.body.data).toEqual({ type: "email", value: "kimlee@gmail.com" });
    for (const owner of ["kim.lee@gmail.com", "kimlee@gmail.com", "k.imlee+x@gmail.com"]) expect((await postJson(owner, { message: "probe" })).status, owner).toBe(403);
    await block("email", "kim+shop@flooded-inbox.dev");
    expect((await postJson("kim@flooded-inbox.dev", { message: "hello" })).status).toBe(200);
  });
});
