import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forms, user } from "../src/db/schema";
import { newFormId } from "../src/lib/ids";
import { walletAddress } from "../src/pipeline/wallet-address";
import { api, createForm, createUser, db, getSubmission, listSubmissions, mockFetch, postJson, signIn } from "./helpers";

const has = (message: string, special: Record<string, string> = {}) => walletAddress({ fields: { message }, special });

// Public addresses: token contracts, Bitcoin's first block and the examples in the address formats' own specs.
const TRON = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const EVM = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const BTC = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
const BECH32 = "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4";
const SOL = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** What was sent on 31 Dec 2026, with the addresses changed. */
const RANSOM = `贵平台存在 system vulnerabilities。请负责人回复：someone@mail.example。1500 USDT-TRC20 请转至 ${TRON}。`;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what has a wallet address in it", () => {
  it.each([
    ["the real one", RANSOM],
    ["Tron", `Send it to ${TRON}`],
    ["Tron with Chinese on both sides", `请转至${TRON}谢谢`],
    ["Ethereum", `Pay here: ${EVM}`],
    ["Ethereum in small letters", `Pay here: ${EVM.toLowerCase()}.`],
    ["Bitcoin", `Send 0.1 BTC to ${BTC} within 48 hours`],
    ["Bitcoin since 2017", `Payment address ${BECH32}`],
    ["Solana", `Solana wallet: ${SOL}`],
    ["split with invisible characters", `Send it to ${TRON.slice(0, 9)}\u200b${TRON.slice(9)}`],
  ])("%s", (_name, message) => {
    expect(has(message)).toBe(true);
  });

  const cut = (address: string, at: number, by = " ") => `${address.slice(0, at)}${by}${address.slice(at)}`;
  it.each([
    ["Tron, as it was done", `Please refund the USDT (TRC-20) to my wallet:\n${cut(TRON, 17)}\nremove the space when copying`],
    ["Tron in groups of four", `Send it to ${TRON.match(/.{1,4}/g)!.join(" ")} today`],
    ["Tron a character at a time", `Send it to ${[...TRON].join(" ")}`],
    ["Tron with a dash", `Send it to ${cut(TRON, 12, " - ")}`],
    ["Tron over two lines", `Send it to ${cut(TRON, 20, "\r\n")}`],
    ["Ethereum", `Pay here: ${cut(EVM, 22)}`],
    ["Ethereum cut twice", `Pay here: ${cut(cut(EVM, 30), 2, "_")} thanks`],
    ["Bitcoin", `Send 0.1 BTC to ${cut(BTC, 15)}`],
    ["Bitcoin since 2017", `Payment address ${cut(BECH32, 20)}`],
    ["Solana", `Solana wallet: ${cut(SOL, 22)}`],
    ["XRP", `Send to ${cut("rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh", 14)}`],
  ])("in pieces: %s", (_name, message) => {
    expect(has(message)).toBe(true);
  });

  it("looks in every field, at the subject, and at the field's name for the crypto word", () => {
    expect(has("hello", { _subject: `Pay ${TRON}` })).toBe(true);
    expect(walletAddress({ fields: { name: "Sam", "SOL address": SOL }, special: {} })).toBe(true);
  });

  it.each([
    ["talk of crypto", "Do you accept Bitcoin or USDT? Our wallet is set up. https://firm.example"],
    ["a price alert", "BTC-5m forecast: down 0.53, buy 0.01, sell 0.02"],
    ["a transaction's hash", `Paid: 0x${"5c504ed432cb51138bcf09aa5e8a410d".repeat(2)}`],
    ["a Google Drive file", "My logo: https://drive.google.com/file/d/1BxiMVs9XRA5nFMdKvBdBZjgmUUqptbs7/view"],
    ["a checksum", "sha256 c512564c31c6f36a4e5c60d3ac5e0a7881e48d5601f12ef24f777b09c6e371f3"],
    ["a key with no crypto about it", `Reference ${SOL}`],
    ["an order number", "Order 1234567890123456789012345678, tracking JD0146000099999999999999, id 9ff9f790-cfc2-4c75-9699-7a8fe0680bde"],
    ["a Tron address with a letter wrong, in pieces", `Order ${TRON.slice(0, 17)} ${TRON.slice(17, -1)}7`],
    ["a transaction's hash in groups", `Paid: 0x${"5c504ed432cb51138bcf09aa5e8a410d".repeat(2).match(/.{8}/g)!.join(" ")}`],
    ["short words and numbers about crypto", "The 3 Tests We Ran On 12 May 2026 Had 4 BTC Payments And 2 USDT Refunds. This Took Us 5 Days In All, Then 6 More."],
    ["phone numbers and postcodes", "Tel 3177969776, M22 9JZ, +44 7984 199 630, 1 Main St, Crypto Ltd, VAT GB 123 4567 89"],
    ["a long word", "Donaudampfschifffahrtsgesellschaftskapitaen and crypto"],
  ])("leaves alone %s", (_name, message) => {
    expect(has(message)).toBe(false);
  });

  it("stays quick on a long message built to make it backtrack", () => {
    const started = Date.now();
    expect(has(`crypto ${"1aB".repeat(30_000)} ${"0xdAC17F ".repeat(1000)}`)).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it.each([
    ["short pieces", "1 a B ".repeat(16_000)],
    ["pieces the length of half an address", `${"T1aBcDeFgHjKmNpQr ".repeat(5000)}`],
    ["0x and hex", "0x a b c d e f 1 2 3 ".repeat(4500)],
    ["gaps", `0x${"a     ".repeat(16_000)}g`],
  ])("stays quick on 100,000 characters of near misses in pieces: %s", (_name, message) => {
    const started = Date.now();
    has(`crypto ${message}`);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe("a wallet address sent to a new no-account form", () => {
  const owner = () => `staff-${newFormId()}@ransom-owner.dev`;

  it("is held, and the address gets no email at all", async () => {
    const http = mockFetch();
    const email = owner();
    expect((await postJson(email, { email: "x@mail.example", message: RANSOM })).status).toBe(200);
    const form = (await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!;
    const [row] = await listSubmissions(form.id);
    expect(row).toMatchObject({ status: "held", retryAt: null });
    expect(row?.meta.spamReasons).toEqual(["wallet_address"]);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails()).toHaveLength(0);
  });

  it("is delivered as usual on an older form or one in an account", async () => {
    mockFetch();
    const statusOn = async (overrides: Parameters<typeof createForm>[0]) => {
      const form = await createForm(overrides);
      await postJson(form.id, { message: RANSOM });
      return (await listSubmissions(form.id))[0]?.status;
    };
    expect(await statusOn({ userId: null, ownerEmail: owner(), createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000 })).toBe("ok");
    expect(await statusOn({ userId: (await signIn()).userId })).toBe("ok");
  });

  it("is queued for delivery once an admin lets it through", async () => {
    mockFetch();
    const form = await createForm({ userId: null, ownerEmail: owner() });
    const { id } = await (await postJson(form.id, { message: RANSOM })).json<{ id: string }>();
    expect((await getSubmission(id))?.status).toBe("held");
    const boss = (await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get()) ?? (await createUser({ email: "boss@sendm8.test" }));
    expect((await api(`/admin/forms/${form.id}/restore`, { method: "POST", headers: (await signIn(boss.id)).headers })).status).toBe(200);
    expect(await getSubmission(id)).toMatchObject({ status: "ok", retryAt: expect.any(Number) });
  });
});
