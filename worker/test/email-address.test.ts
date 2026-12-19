import { env } from "cloudflare:workers";
import { inArray } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { getDb } from "../src/db/client";
import { forms } from "../src/db/schema";
import { newFormId } from "../src/lib/ids";
import { inboxKey, ownDomain, ownedInbox, plusBase, plusVariantsPattern, reachesInboxOf, undeliverableDomain } from "../src/lib/email-address";

describe("plus addressing", () => {
  it("strips the tag and lowercases", () => {
    expect(plusBase("Kim+Folio@Gmail.com")).toBe("kim@gmail.com");
    expect(plusBase("kim@gmail.com")).toBe("kim@gmail.com");
    expect(plusBase("+tag@gmail.com")).toBe("+tag@gmail.com");
    expect(plusBase("no-at-sign")).toBe("no-at-sign");
  });

  it("lets a base address own its tags, but never the other way round", () => {
    expect(reachesInboxOf("kim+folio@gmail.com", "kim@gmail.com")).toBe(true);
    expect(reachesInboxOf("KIM@gmail.com", "kim@gmail.com")).toBe(true);
    expect(reachesInboxOf("kim@gmail.com", "kim+folio@gmail.com")).toBe(false);
    expect(reachesInboxOf("kim+blog@gmail.com", "kim+folio@gmail.com")).toBe(false);
    expect(reachesInboxOf("kimberly+x@gmail.com", "kim@gmail.com")).toBe(false);
    expect(reachesInboxOf("kim+x@gmail.co", "kim@gmail.com")).toBe(false);
  });

  it("builds an escaped LIKE pattern, only for untagged addresses", () => {
    expect(plusVariantsPattern("kim@gmail.com")).toBe("kim+%@gmail.com");
    expect(plusVariantsPattern("k_m%!@x.com")).toBe("k!_m!%!!+%@x.com");
    expect(plusVariantsPattern("kim+a@gmail.com")).toBeNull();
    expect(plusVariantsPattern("nope")).toBeNull();
  });
});

describe("inboxKey", () => {
  it("gives every +tag of an address the same inbox, on any domain", () => {
    expect(inboxKey("Kim+Folio@Example.org")).toBe("kim@example.org");
    expect(inboxKey("kim+a+b@example.org")).toBe("kim@example.org");
    expect(inboxKey("kbxfyva9+stats@mail.grokbot.com")).toBe(inboxKey("kbxfyva9+raingo@mail.grokbot.com"));
    // Dots matter outside Gmail: these are two different people.
    expect(inboxKey("jo.smith@example.org")).toBe("jo.smith@example.org");
    expect(inboxKey("jo.smith@example.org")).not.toBe(inboxKey("josmith@example.org"));
  });

  it("ignores dots in Gmail addresses and treats googlemail.com as gmail.com", () => {
    // The Dec 2026 subscription bombing used ~310 aliases like this for each of three Gmail inboxes.
    const inbox = "victimname@gmail.com";
    for (const alias of ["victimname+sm8vgv0h@gmail.com", "Victim.Name@gmail.com", "v.i.c.t.i.m.n.a.m.e+x@GMAIL.com", "victim.name+q1@googlemail.com", "victimname@googlemail.com"]) {
      expect(inboxKey(alias), alias).toBe(inbox);
    }
    expect(inboxKey("victimname@gmail.co")).toBe("victimname@gmail.co");
  });

  it("ignores trailing dots on the domain, which mail servers ignore too", () => {
    expect(inboxKey("victim@gmail.com.")).toBe("victim@gmail.com");
    expect(inboxKey("v.ictim+x@googlemail.com..")).toBe("victim@gmail.com");
    expect(inboxKey("kim+a@example.org...")).toBe("kim@example.org");
  });

  it("leaves odd addresses as they are, lowercased", () => {
    expect(inboxKey(" +tag@Example.org ")).toBe("+tag@example.org");
    expect(inboxKey("no-at-sign")).toBe("no-at-sign");
  });
});

describe("ownedInbox", () => {
  it("is the inbox key only when owning the address proves owning the inbox", () => {
    expect(ownedInbox("V.ictim+login@GoogleMail.com")).toBe("victim@gmail.com");
    expect(ownedInbox("kim@example.org")).toBe("kim@example.org");
    expect(ownedInbox("kim@example.org.")).toBe("kim@example.org");
    expect(ownedInbox("kim+shop@example.org")).toBeNull();
  });
});

describe("reserved domains", () => {
  it("spots addresses that can never receive mail", () => {
    expect(undeliverableDomain("alex@example.com")).toBe("example.com");
    expect(undeliverableDomain("a@Mail.Example.ORG.")).toBe("example.org");
    expect(undeliverableDomain("a@example.com..")).toBe("example.com");
    expect(undeliverableDomain("a@site.test")).toBe(".test");
    expect(undeliverableDomain("a@nas.home.arpa")).toBe(".home.arpa");
    expect(undeliverableDomain("a@localhost")).toBe(".localhost");
    expect(undeliverableDomain("a@gmail.com")).toBeNull();
    expect(undeliverableDomain("a@notexample.com")).toBeNull();
    expect(undeliverableDomain("a@latest.dev")).toBeNull();
    expect(undeliverableDomain("nope")).toBeNull();
  });
});

describe("ownDomain", () => {
  it("matches the instance's domain and its subdomains, and nothing else", () => {
    const app = "https://sendm8.com";
    expect(ownDomain("test@sendm8.com", app)).toBe(true);
    expect(ownDomain("HELLO@Mail.Sendm8.com.", app)).toBe(true);
    expect(ownDomain("test@sendm8.com..", app)).toBe(true);
    expect(ownDomain("a@www.sendm8.com", "https://www.sendm8.com")).toBe(true);
    expect(ownDomain("a@sendm8.com", "https://app.sendm8.com")).toBe(true);
    expect(ownDomain("a@notsendm8.com", app)).toBe(false);
    expect(ownDomain("a@sendm8.co", app)).toBe(false);
    expect(ownDomain(null, app)).toBe(false);
  });
});

describe("owner_inbox backfill", () => {
  it("gives existing forms the same inbox as inboxKey()", async () => {
    const migration = env.TEST_MIGRATIONS.find((m) => m.name.startsWith("0011_"))!;
    const backfill = migration.queries.find((q) => q.includes("UPDATE"))!;
    const stamp = Date.now();
    const owners = [
      `Name+sm8vgv0h${stamp}@gmail.com`,
      `n.a.m.e${stamp}@GoogleMail.com`,
      `kbxfyva9+stats${stamp}@mail.grokbot.com`,
      `jo.smith${stamp}@example.org`,
      `plain${stamp}@example.org`,
      `+tag${stamp}@example.org`,
      `.+x${stamp}@gmail.com`,
      `v.ictim${stamp}@gmail.com..`,
      `kim+a${stamp}@example.org.`,
    ];
    const ids = owners.map(() => newFormId());
    for (const [i, ownerEmail] of owners.entries()) {
      await getDb(env).insert(forms).values({ id: ids[i]!, userId: null, name: "Old form", ownerEmail, createdAt: stamp });
    }
    await getDb(env).insert(forms).values({ id: newFormId(), userId: null, name: "No owner", createdAt: stamp });
    await env.DB.prepare(backfill).run();

    const rows = await getDb(env).select({ id: forms.id, ownerInbox: forms.ownerInbox }).from(forms).where(inArray(forms.id, ids)).all();
    for (const [i, ownerEmail] of owners.entries()) {
      expect(rows.find((r) => r.id === ids[i])?.ownerInbox, ownerEmail).toBe(inboxKey(ownerEmail));
    }
  });
});
