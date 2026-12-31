import type { ParsedSubmission } from "./parse";

/** The spam reason a message held for giving a crypto wallet address has. */
export const WALLET_ADDRESS = "wallet_address";

/**
 * A crypto wallet address anywhere in a message, which is how a ransom or an "investment" is paid. Someone
 * demanding 1,500 USDT over made-up "system vulnerabilities" (31 Dec 2026) got past crypto-lure.ts, having no
 * link in the message, only the address to pay.
 *
 * A strong sign, not proof: a donation page or a token sale gives addresses too. So it only holds messages
 * to new no-account endpoints (assessSpam), for an operator to look at, and never bins one. When it was added,
 * the ransom was the only one of 4,547 stored messages with an address in it.
 */

/** Shapes nothing else has. No `\b`: Chinese and Japanese run straight into the address. */
const UNMISTAKABLE = [
  // Ethereum, BNB Chain, Polygon and the rest. A transaction's hash is longer, and isn't an address.
  /(?<![a-z0-9])0x[a-f0-9]{40}(?![a-z0-9])/i,
  // Bitcoin and Litecoin since 2017, and Cardano
  /(?<![a-z0-9])(?:bc1|ltc1)[02-9ac-hj-np-z]{38,59}(?![a-z0-9])/i,
  /(?<![a-z0-9])addr1[02-9ac-hj-np-z]{50,100}(?![a-z0-9])/i,
];

const B58 = "[1-9A-HJ-NP-Za-km-z]";
/** Capitals, small letters and a digit all in it, as a random address has and a long word or number hasn't. */
const mixed = (address: string) => /[A-Z]/.test(address) && /[a-z]/.test(address) && /\d/.test(address);
const anywhere = (body: string) => new RegExp(`(?<![A-Za-z0-9_-])(?:${body})(?![A-Za-z0-9_-])`, "g");

/** Tron (most USDT scams), Monero and TON: long and particular enough once they're mixed. */
const RANDOM_LOOKING = anywhere(`T${B58}{33}|[48]${B58}{94}|[EU]Q[A-Za-z0-9_-]{46}`);

/** Older Bitcoin, Litecoin, Dogecoin, XRP and Solana: file ids and keys look the same, so these need a crypto word too. */
const LOOKALIKE = anywhere(`[13]${B58}{25,33}|[LMD]${B58}{33}|r${B58}{24,34}|${B58}{43,44}`);
const CRYPTO_WORD =
  /(?<![a-z])(?:crypto\w*|bitcoins?|btc|ethereum|eth|usdt|usdc|tether|solana|sol|xrp|ripple|litecoin|ltc|dogecoin|doge|bnb|trc-?20|erc-?20|bep-?20|spl|wallets?|billetera|carteira|portefeuille|blockchain)(?![a-z])|кошел|крипт|биткоин|钱包|錢包|比特币|比特幣|ウォレット|지갑|محفظة|ארנק/;

/** As much as a whole submission may hold in one field, so padding in front doesn't push the address past the check. */
const MAX_CHARS = 100_000;

/** Without invisible characters, full-width letters made plain. Capitals are kept: they're part of an address. */
const plain = (text: string) =>
  text
    .slice(0, MAX_CHARS)
    .normalize("NFKC")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "");

/** Whether a submission has a crypto wallet address in it, whichever field it's in. */
export function walletAddress({ fields, special }: Pick<ParsedSubmission, "fields" | "special">): boolean {
  const text = plain([special._subject ?? "", ...Object.values(fields).flat()].join("\n"));
  if (UNMISTAKABLE.some((pattern) => pattern.test(text))) return true;
  if ((text.match(RANDOM_LOOKING) ?? []).some(mixed)) return true;
  // The field's name counts as the crypto word: "SOL wallet: 7xKX…".
  return (text.match(LOOKALIKE) ?? []).some(mixed) && CRYPTO_WORD.test(`${text}\n${plain(Object.keys(fields).join("\n"))}`.toLowerCase());
}
