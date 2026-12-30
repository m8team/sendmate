import type { ParsedSubmission } from "./parse";

/** The spam reason a held lure carries. */
export const PHISHING_LURE = "phishing_lure";

/**
 * The "there's a problem with your account, verify it here" message that banks, mail providers and wallets
 * get impersonated with. Someone sent one through sendm8 to staff at a central bank (23 Dec 2026): posting to
 * an address nobody has used opens an endpoint for it, and if its owner confirms, we email them what waits.
 *
 * It takes all three parts, since each is ordinary alone: a link, trouble with an account ("unusual login
 * attempt", "access restricted"), and the reader told to act on *their* account ("verify your details").
 * "Your" is what tells the lure from a customer writing that their own account is locked. In English the
 * trouble can say it instead ("your account is locked"), and then any call to act will do ("click here").
 * The word lists cover the languages below and no others, and only this kind of lure: not a parcel fee, a
 * tax refund or an invoice, which real shops and apps write about too.
 *
 * Text is matched lower case, without accents, on one line.
 */
const TROUBLE = [
  // English
  /\b(unusual|suspicious|unauthori[sz]ed|unrecogni[sz]ed|unknown)\b.{0,40}\b(log-?ins?|sign-?ins?|activity|access|attempts?|transactions?|payments?|charges?|devices?)\b/,
  /\b(accounts?|access|profile|card|wallet|mailbox|banking)\b.{0,60}\b(suspended|restricted|locked|limited|blocked|disabled|deactivated|frozen|on hold|terminated)\b/,
  /\b(suspended|restricted|locked|limited|blocked|disabled|deactivated|frozen)\b.{0,40}\b(accounts?|access|profile|card|wallet|mailbox|banking)\b/,
  /\b(password|mailbox|account)\b.{0,30}\b(expires?|expired|expiring|is (almost )?full)\b/,
  /\b(mailbox|inbox|storage)\b.{0,30}\bfull\b/,
  /\bnew (log-?in|sign-?in|device)\b.{0,30}\byour\b/,
  // Spanish and Portuguese
  /\b(actividad|atividade|acceso|acesso|inicio de sesion|intento|tentativa|login)\b.{0,40}\b(inusual|incomum|sospechos[oa]|suspeit[oa]|no autorizad[oa]|nao autorizad[oa]|no reconocid[oa])/,
  /\b(cuenta|conta|acceso|acesso|tarjeta|cartao)\b.{0,60}\b(suspendid[oa]|suspens[oa]|bloquead[oa]|restringid[oa]|restrit[oa]|limitad[oa]|desactivad[oa]|desativad[oa])/,
  // French
  /\b(activite|connexion|tentative|acces)\b.{0,40}\b(inhabituel|suspect|non autorise)/,
  /\b(compte|acces|carte)\b.{0,60}\b(suspendu|bloque|restreint|limite|desactive)/,
  // German
  /\b(ungewohnlich|verdachtig|unbefugt)\w*.{0,40}\b(anmeld|aktivitat|zugriff|login|transaktion)/,
  /\b(\w*konto|zugang|karte)\b.{0,60}\b(gesperrt|eingeschrankt|blockiert|deaktiviert)/,
  // Italian
  /\b(attivita|accesso|tentativo)\b.{0,40}\b(insolit|sospett|non autorizzat)/,
  /\b(conto|account|accesso|carta)\b.{0,60}\b(sospes[oa]|bloccat[oa]|limitat[oa]|disattivat[oa])/,
  // Indonesian
  /\b(aktivitas|login|akses|masuk)\b.{0,40}\b(tidak biasa|mencurigakan|tidak sah)\b/,
  /\b(akun|rekening|akses|kartu)\b.{0,60}\b(ditangguhkan|dibekukan|diblokir|dibatasi|dikunci)\b/,
  // Swahili
  /\bakaunti\b.{0,60}\b(imefungwa|imesitishwa|imezuiwa|imefungiwa)\b/,
];

const DEMAND = [
  /\b(verify|confirm|validate|update|restore|re-?activate|unlock|secure|recover|review|reset|renew)\b.{0,20}\byour\b.{0,30}\b(accounts?|identity|details|information|access|profile|card|payment|password|wallet|mailbox|banking|log-?in)\b/,
  /\b(verifi|confirm|valid|actualic|actualiz|atualiz)\w*.{0,20}\b(sus?|tus?|suas?|seus?|tuas?|teus?)\b.{0,30}\b(cuenta|conta|identidad|identidade|datos|dados|informacion|informacoes|acceso|acesso|tarjeta|cartao)\b/,
  /\b(verifi|confirm|valid|mett|mise)\w*.{0,20}\b(votre|vos)\b.{0,30}\b(compte|identite|informations|coordonnees|donnees|acces|carte)\b/,
  /\b(ihre?n?|deine?n?)\b.{0,20}\b(\w*konto|identitat|\w*daten|zugang|karte|angaben)\b.{0,40}\b(\w*bestatig|verifizier|\w*aktualisier|\w*pruf)/,
  /\b(bestatig|verifizier|aktualisier|uberpruf)\w*.{0,20}\b(ihre?n?|deine?n?)\b.{0,20}\b(\w*konto|identitat|\w*daten|zugang|karte|angaben)\b/,
  /\b(verific|conferm|aggiorn)\w*.{0,20}\b(tuo|tua|tuoi|suo|sua|suoi|vostr[oaie])\b.{0,30}\b(account|conto|identita|dati|accesso|carta)\b/,
  /\b(verifikasi|konfirmasi|perbarui)\w*.{0,20}\b(akun|rekening|data|identitas|akses|kartu)\b/,
  /\b(thibitisha|hakikisha)\b.{0,30}\b(akaunti|taarifa|utambulisho)\b/,
];

/** English: the reader's own account in trouble. Nothing between "your" and the noun but a name or two, and no new clause after it. */
const YOUR_TROUBLE =
  /\byour\b[^.,;:!?]{0,24}\b(accounts?|access|profile|card|wallet|mailbox|banking|password|membership|subscription|id|page|storage)\b[^.,;!?]{0,60}\b(suspended|suspension|restricted|locked|limited|blocked|disabled|deactivated|closed|deleted|frozen|on hold|terminated|expires?|expired|expiring|full)\b/;

const CALL_TO_ACT = /\b(click(ing)?|tap|follow|visit|log ?in|sign ?in|go to|appeal|act now|complete|upgrade|renew|update|verify|confirm|validate|unlock|restore|re-?activate|resolve)\b/;

/** A web address, with or without its scheme ("bit.ly/2ab" is still a link in most mail apps). */
export const LINK = /https?:\/\/|\bwww\.|\b[a-z0-9-]+\.[a-z]{2,}\/[a-z0-9]/;

/** More than any lure needs, so a long message costs no more than a short one. */
const MAX_CHARS = 20_000;

/** Lower case, one line, without accents or the invisible characters used to split words past a filter. */
export const plain = (text: string) =>
  text
    .slice(0, MAX_CHARS)
    .normalize("NFKD")
    .replace(/[\p{M}\u00ad\u200b-\u200f\u2060\ufeff]/gu, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .toLowerCase();

/** Whether a message reads as an account-problem phishing lure: a link, the trouble and the demand, all three. */
export function phishingLure({ fields, special }: Pick<ParsedSubmission, "fields" | "special">): boolean {
  const text = plain([special._subject ?? "", ...Object.values(fields).flat()].join("\n"));
  if (!LINK.test(text)) return false;
  return (YOUR_TROUBLE.test(text) && CALL_TO_ACT.test(text)) || (TROUBLE.some((pattern) => pattern.test(text)) && DEMAND.some((pattern) => pattern.test(text)));
}
