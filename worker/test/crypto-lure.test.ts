import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forms } from "../src/db/schema";
import { newFormId } from "../src/lib/ids";
import { cryptoLure } from "../src/pipeline/crypto-lure";
import { createForm, db, listSubmissions, mockFetch, postJson, signIn } from "./helpers";

const reads = (message: string, special: Record<string, string> = {}) => cryptoLure({ fields: { message }, special });

/** What was sent to two people in crypto on 30 Dec 2026, with the wallet names and the link changed. */
const LURE = "Coin98 Wallet: wallets example.c98 / sample.c98 require verification. Verify: https://x.example/ (desktop: https://dapps.example/browser?url=x)";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what reads as a crypto scam", () => {
  it.each([
    ["the real one", LURE],
    ["one wallet", "Coin98 Wallet: wallet example.bta requires verification. Verify: https://x.example/"],
    ["verify your wallet", "MetaMask notice: please validate your wallet before Friday https://x.example"],
    ["a migration", "All Ledger Live users must act. Migrate your wallet to the new network: https://x.example"],
    ["the recovery phrase", "Trezor support: enter your 24-word recovery phrase to restore access https://x.example"],
    ["an airdrop", "You are eligible for the ARB airdrop. Connect your wallet to claim: https://x.example"],
    ["a forgotten balance", "Your account holds 1.35 BTC ready to withdraw. Log in: https://x.example"],
    ["split with invisible characters", "MetaMask: your wal\u200blet requires veri\u00adfication https://x.example"],
    ["Spanish", "MetaMask: verifique su billetera hoy https://x.example"],
    ["Portuguese", "Binance: valide sua carteira agora https://x.example"],
    ["French", "MetaMask : vérifiez votre portefeuille https://x.example"],
    ["Italian", "MetaMask: verifica il tuo portafoglio https://x.example"],
    ["Vietnamese", "Coin98: vui lòng xác minh ví của bạn https://x.example"],
  ])("%s", (_name, message) => {
    expect(reads(message)).toBe(true);
  });

  it("counts the subject line too", () => {
    expect(reads("Verify: https://x.example", { _subject: "MetaMask wallet requires verification" })).toBe(true);
  });

  it.each([
    ["a price alert", "BTC-5m forecast: down 0.53, buy 0.01, sell 0.02. https://chart.example"],
    ["a trading bot's payout", "Withdrawal complete: 0.5 BTC sent to cold storage. https://explorer.example/tx/1"],
    ["the scam without a link", "Coin98 Wallet: wallet example.bta requires verification."],
    ["a customer's own wallet", "My MetaMask wallet requires verification every time I log in. Screenshot: https://i.example/1.png"],
    ["a bug report", "The connect wallet button does nothing on your dapp, see https://i.example/2.png"],
    ["a leather wallet", "Please verify the wallet colour before you ship my order: https://shop.example/orders/42"],
    ["safety advice", "Crypto tip: never enter your recovery phrase on a website. More: https://blog.example"],
    ["a job enquiry", "We're hiring a Solana developer to build wallet verification. Details: https://jobs.example"],
    ["a project brief", "We need a web3 app that can verify the user's wallet and show their tokens. Brief: https://firm.example/brief"],
    ["another brief", "Crypto startup here. Our wallet login needs work: authentication is slow. https://firm.example"],
    ["a payment question", "Do you accept USDT or Bitcoin? Our site is https://firm.example"],
    ["news", "Digital wallets reach informal markets in 2027, says the central bank. Blockchain pilots follow. https://news.example"],
  ])("leaves alone %s", (_name, message) => {
    expect(reads(message)).toBe(false);
  });

  it("stays quick on a long message built to make it backtrack", () => {
    const started = Date.now();
    expect(reads(`https://x.example crypto ${"wallet requires claim airdrop enter ".repeat(5000)}`)).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

describe("a crypto scam sent to an address nobody has confirmed", () => {
  const owner = () => `staff-${newFormId()}@wallet-owner.dev`;

  it("is held, and the address gets no email at all", async () => {
    const http = mockFetch();
    const email = owner();
    expect((await postJson(email, { email: "security@wallet.example", message: LURE })).status).toBe(200);
    const form = (await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!;
    const [row] = await listSubmissions(form.id);
    expect(row).toMatchObject({ status: "held", retryAt: null });
    expect(row?.meta.spamReasons).toEqual(["phishing_lure"]);
    await new Promise((r) => setTimeout(r, 100));
    expect(http.emails()).toHaveLength(0);
  });

  it("still reaches a form in an account", async () => {
    mockFetch();
    const form = await createForm({ userId: (await signIn()).userId });
    await postJson(form.id, { message: LURE });
    expect((await listSubmissions(form.id))[0]?.status).toBe("ok");
  });
});
