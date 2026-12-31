import { createHash } from "node:crypto";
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

/*
 * The same addresses written in pieces ("TR7NHqje KQxGTCi8…"), which someone did within minutes of being held,
 * with a note asking the reader to take the spaces out (31 Dec 2026). Ordinary words run together look like an
 * address far more easily than one unbroken string does, so each kind has to prove itself another way here.
 */

/** What may come between two pieces: a few characters, none of them a letter or a digit. */
const GAP = "[^\\p{L}\\p{N}]{0,5}";
/** These start in a way words don't. Not the front of a transaction's hash printed in groups. */
const SPLIT_UNMISTAKABLE = [
  new RegExp(`(?<![a-z0-9])0${GAP}x(?:${GAP}[a-f0-9]){40}(?![a-z0-9])(?!${GAP}[a-f0-9]{8})`, "iu"),
  new RegExp(`(?<![a-z0-9])(?:bc1|ltc1)(?:${GAP}[02-9ac-hj-np-z]){38}`, "iu"),
];

/** Bitcoin's alphabet, and XRP's own order of the same characters. */
const ALPHABETS = ["123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz", "rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz"];
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest();

/** Whether the checksum built into a Tron, older Bitcoin, Litecoin, Dogecoin or XRP address adds up: no chance match. */
function checksumHolds(address: string): boolean {
  return ALPHABETS.some((alphabet) => {
    let value = 0n;
    for (const char of address) value = value * 58n + BigInt(alphabet.indexOf(char));
    const hex = value.toString(16).padStart(50, "0");
    if (hex.length !== 50) return false;
    const bytes = Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
    return sha256(sha256(bytes.subarray(0, 21))).subarray(0, 4).every((byte, i) => byte === bytes[21 + i]);
  });
}

/** Solana, Monero and TON have no checksum to try cheaply, so every piece has to be long and random-looking itself. */
const RANDOM_PIECE_MIN = 10;
const RANDOM_LENGTHS = new Set([43, 44, 48, 95]);
const LONGEST = 95;
/** Far more than a message with an address in it needs, so one made of near misses can't take long. */
const MAX_CHECKSUMS = 2000;

/** Whether pieces next to each other join up into an address. One in a single piece is left to the rules above. */
function splitAddress(text: string, cryptoWord: () => boolean): boolean {
  if (SPLIT_UNMISTAKABLE.some((pattern) => pattern.test(text))) return true;
  const pieces = [...text.matchAll(/[A-Za-z0-9]+/g)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));
  const joins = pieces.map((piece, i) => i > 0 && /^[^\p{L}\p{N}]{1,5}$/u.test(text.slice(pieces[i - 1]!.end, piece.start)));
  let checksums = 0;
  for (let i = 0; i < pieces.length; i++) {
    let joined = pieces[i]!.text;
    let random = joined.length >= RANDOM_PIECE_MIN && mixed(joined);
    for (let j = i + 1; j < pieces.length && joins[j]; j++) {
      const piece = pieces[j]!.text;
      joined += piece;
      if (joined.length > LONGEST) break;
      random &&= piece.length >= RANDOM_PIECE_MIN && mixed(piece);
      if (random && RANDOM_LENGTHS.has(joined.length) && cryptoWord()) return true;
      if (joined.length > 35 && !random) break;
      if (joined.length < 26 || joined.length > 35 || !/^[13TLMDAr]/.test(joined) || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(joined) || !mixed(joined)) continue;
      if (++checksums > MAX_CHECKSUMS) return false;
      if (checksumHolds(joined)) return true;
    }
  }
  return false;
}

/** As much as a whole submission may hold in one field, so padding in front doesn't push the address past the check. */
const MAX_CHARS = 100_000;

/** Without invisible characters, full-width letters made plain. Capitals are kept: they're part of an address. */
const plain = (text: string) =>
  text
    .slice(0, MAX_CHARS)
    .normalize("NFKC")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "");

/** Whether a submission has a crypto wallet address in it, whole or in pieces, whichever field it's in. */
export function walletAddress({ fields, special }: Pick<ParsedSubmission, "fields" | "special">): boolean {
  const text = plain([special._subject ?? "", ...Object.values(fields).flat()].join("\n"));
  if (UNMISTAKABLE.some((pattern) => pattern.test(text))) return true;
  if ((text.match(RANDOM_LOOKING) ?? []).some(mixed)) return true;
  // The field's name counts as the crypto word: "SOL wallet: 7xKX…".
  const cryptoWord = () => CRYPTO_WORD.test(`${text}\n${plain(Object.keys(fields).join("\n"))}`.toLowerCase());
  if ((text.match(LOOKALIKE) ?? []).some(mixed) && cryptoWord()) return true;
  return splitAddress(text, cryptoWord);
}
