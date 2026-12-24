import { describe, expect, it } from "vitest";
import { submissionContents } from "../src/admin/contents";
import { cardDetails } from "../src/pipeline/card-details";
import { createForm, listSubmissions, mockFetch, postJson, signIn } from "./helpers";

const reads = (fields: Record<string, string | string[]>, special: Record<string, string> = {}) => cardDetails({ fields, special });

// Test numbers the card networks publish. The layout is the kit's.
const KIT = "Unique ID: 7a8fcb37-af7c-4ed2-99dd-6e4871ed8fb0\n\nName on card: Alex Tester\n\nFull card number: 4111111111111111\n\nExpiry month/year: 12/2030\n\nCVV: 123\n\nSix-digit sort code: 123456";

describe("what counts as card details", () => {
  it.each([
    ["the kit's message", { message: KIT }],
    ["one line, spaced", { message: "Card: 4111 1111 1111 1111. CVV 123. Bank sort 12-34-56" }],
    ["the expiry straight after the number", { message: "5555-5555-5555-4444 12/30 cvc: 999" }],
    ["Amex and its four digits", { message: "378282246310005, security code 1234" }],
    ["the code on the next line", { message: "4242424242424242\nCVV:\n123" }],
    ["a hint between the label and the code", { message: "4242424242424242 CVV (3 digits): 123" }],
    ["fields of other names", { number: "4242 4242 4242 4242", cardSecurityCode: "123" }],
    ["JSON in a field", { payload: '{"pan":"4242424242424242","cvv":"123"}' }],
    ["full-width digits", { message: "カード ４２４２４２４２４２４２４２４２ CVV １２３" }],
    ["Spanish", { message: "Tarjeta 4242424242424242, código de seguridad: 123" }],
    ["French", { message: "Carte 4242424242424242, code de sécurité : 123" }],
    ["German", { message: "Karte 4242424242424242, Prüfnummer: 123" }],
  ])("%s", (_name, fields) => {
    expect(reads(fields)).toBe(true);
  });

  it("the subject counts too", () => {
    expect(reads({ message: "CVV 123" }, { _subject: "4242424242424242" })).toBe(true);
  });

  it.each([
    ["a card number alone", { message: "I was charged on 4242424242424242" }],
    ["a code alone", { message: "Your checkout says my CVV 123 is wrong" }],
    ["the last four digits", { message: "Card ending 4242, CVV 123" }],
    ["a number that fails the check digit", { message: "Order 4242424242424241, CVV 123" }],
    ["a question about the CVV", { message: "Order 4242424242424242: where do I find the CVV?" }],
    ["three digits with no label", { message: "4242424242424242, room 123" }],
    ["phone numbers", { phone: "+44 7506 114431", other: "03245187246 03408107928", message: "security code 1234" }],
    ["ids and times", { message: "be788f2e-c565-48f7-b43c-6a82d3306035 2026-12-24T11:54:07.971Z cvv 123" }],
  ])("not %s", (_name, fields) => {
    expect(reads(fields)).toBe(false);
  });

  it("stays quick on long input built to slow it down", () => {
    const started = Date.now();
    expect(reads({ a: "1 ".repeat(50_000), b: "1".repeat(100_000), c: "cvv ".repeat(25_000), d: `${"4".repeat(50_000)}x` })).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe("a message with card details in it", () => {
  it("is held and not delivered, on account forms and old ones too", async () => {
    const http = mockFetch();
    const day = 24 * 60 * 60 * 1000;
    for (const form of [await createForm({ userId: (await signIn()).userId }), await createForm({ userId: null, ownerEmail: "owner@card-owner.dev", createdAt: Date.now() - 30 * day })]) {
      expect((await postJson(form.id, { email: "a@site.co", message: KIT })).status).toBe(200);
      const [row] = await listSubmissions(form.id);
      expect(row).toMatchObject({ status: "held", retryAt: null });
      expect(row?.meta.spamReasons).toEqual(["card_details"]);
    }
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails()).toHaveLength(0);
  });

  it("goes through on a form an admin has reviewed", async () => {
    mockFetch();
    const form = await createForm({ reviewedAt: Date.now() });
    await postJson(form.id, { message: KIT });
    expect((await listSubmissions(form.id))[0]?.status).toBe("ok");
  });

  it("stays hidden in the admin console until asked for", () => {
    const data = JSON.stringify({ name: "Alex", message: KIT });
    const contents = submissionContents(data, { spamReasons: ["card_details"] });
    expect(contents.fields.map((f) => [f.name, f.value, f.sensitive])).toEqual([["name", "Alex", false], ["message", null, true]]);
    expect(contents.preview).toBe("Alex");
    expect(submissionContents(data, { spamReasons: ["card_details"] }, { full: true, reveal: true }).fields[1]?.value).toBe(KIT);
  });
});
