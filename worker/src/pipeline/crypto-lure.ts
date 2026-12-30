import type { ParsedSubmission } from "./parse";
import { LINK, plain } from "./phishing-lure";

/**
 * The scams that empty crypto wallets: "wallet X requires verification", "connect your wallet to claim the
 * airdrop", "enter your recovery phrase". Someone posing as Coin98 Wallet sent the first kind to two addresses
 * nobody had used (30 Dec 2026). The account lure rule missed it, since it names the wallet and never says "your".
 *
 * Talking about crypto is not enough: one form gets hundreds of Bitcoin price alerts from its owner's own
 * script. It takes a link, a crypto word and one of the asks below.
 *
 * Text is matched as in phishing-lure.ts: lower case, without accents, on one line.
 */
const CRYPTO =
  /\b(crypto\w*|blockchain|web3|dapps?|defi|nfts?|airdrops?|bitcoin|btc|ethereum|eth|usdt|usdc|bnb|solana|tokens?|metamask|coin98|coinbase|binance|trust ?wallet|walletconnect|phantom wallet|exodus wallet|ledger (wallet|live|nano|device)|trezor|(seed|recovery|secret) phrase)\b/;

const COIN_AMOUNT = /\d\s?(btc|bitcoins?|eth|ethereum|usdt|usdc|bnb|sol|solana)\b|\$\s?\d[\d,.]*\s?(in|of|worth of) (btc|bitcoin|eth|ethereum|usdt|usdc|crypto\w*)\b/;

const CHECK = "(re-?)?(verif|validat|synchroni[sz]|migrat|activat|rectif)";

/** The wallet has to be verified, whoever's it's said to be. */
const WALLET_DEMAND = [
  new RegExp(`\\bwallets?\\b.{0,60}\\b(requires?|required|needs?|must|has to|have to|pending|awaiting)\\b.{0,15}\\b${CHECK}`),
  new RegExp(`\\b${CHECK}\\w*\\b.{0,20}\\b(your|this|these)\\b.{0,30}\\bwallets?\\b`),
  // Spanish, Portuguese, French and Italian
  /\b(verifi|valid|confirm|conferm|sincroni|synchronis)\w*\b.{0,20}\b(sus?|tus?|suas?|votre|vos|tuo|suo)\b.{0,20}\b(billetera|cartera|carteira|portefeuille|portafoglio|wallet)\b/,
  // Vietnamese: "verify ... wallet"
  /\bxac (minh|thuc|nhan)\b.{0,30}\bvi\b/,
];

/** Somebody writing about their own wallet, which is a customer asking for help. */
const OWN_WALLET = /\b(my|our)\b( [\w.-]+){0,3} wallets?\b/;

/** Nobody genuine asks for the words that open a wallet. "Never share" is the advice, not the ask. */
const PHRASE_ASK = /\b(enter|provide|submit|confirm|verify|validate|import|type|send|input)\b.{0,30}\byour\b.{0,30}\b((seed|recovery|secret|backup|mnemonic|12-?word|24-?word) (phrase|words)|private keys?)\b/;
const PHRASE_ADVICE = /\b(never|don't|do not)\b.{0,40}\b(phrase|private keys?)\b/;

/** Free coins, once the wallet is connected. */
const GIVEAWAY = /\b(claim|unclaimed|eligible)\b.{0,60}\b(airdrops?|tokens?|rewards?|nfts?|btc|bitcoin|eth|usdt|usdc|bnb)\b|\b(airdrops?|tokens?|rewards?)\b.{0,60}\b(claim|eligible)\b/;
const CONNECT = /\b(connect|link)(ing)?\b.{0,20}\bwallets?\b/;

/** A balance the reader never knew about, theirs to take out. */
const WINDFALL = /\byour?\b.{0,80}\b(unclaimed|ready (to|for) withdraw\w*|awaiting withdrawal|pending (withdrawal|payout|transfer))\b|\b(claim|withdraw) (it|your)\b/;

/** Whether a message reads as a crypto scam: a link, a crypto word and an ask only a scam makes. */
export function cryptoLure({ fields, special }: Pick<ParsedSubmission, "fields" | "special">): boolean {
  const text = plain([special._subject ?? "", ...Object.values(fields).flat()].join("\n"));
  if (!LINK.test(text) || !CRYPTO.test(text)) return false;
  return (
    (!OWN_WALLET.test(text) && WALLET_DEMAND.some((pattern) => pattern.test(text))) ||
    (PHRASE_ASK.test(text) && !PHRASE_ADVICE.test(text)) ||
    (GIVEAWAY.test(text) && CONNECT.test(text)) ||
    (COIN_AMOUNT.test(text) && WINDFALL.test(text))
  );
}
