/** The spam reason a message held for carrying card details has. */
export const CARD_DETAILS = "card_details";

/**
 * A full card number together with its security code, anywhere in a message. A phishing kit posing as TV
 * Licensing (24 Dec 2026) had its server write what people typed into one `message` field, so the check on
 * field names saw nothing and all 17 were delivered. No form needs both: a real payment page sends them to
 * its payment provider, never to an inbox.
 *
 * It takes both, since each is ordinary alone: order and tracking numbers can pass for a card number, and
 * "where do I find the CVV?" is a fair question. The code only counts with its label, in the field's name or
 * in the text, as three or four digits say nothing by themselves.
 */

/** Digits with at most one space, dot or dash between them. Nothing after the run, so it never backtracks. */
const DIGIT_RUN = /(?<![a-z0-9])\d(?:[ .-]?\d){12,}/g;

/** How the card networks' numbers start, with the lengths they come in. */
const CARD = /^(?:4(?:\d{12}|\d{15}|\d{18})|5[1-5]\d{14}|2[2-7]\d{14}|3[47]\d{13}|3[0689]\d{12}|35\d{14}|6(?:011|2|4[4-9]|5)\d{10,17}|(?:50|5[6-8]|6\d)\d{10,17})$/;

const CODE_LABEL =
  "(?<![a-z])(?:cvv2?|cvc2?|cvn|(?:card )?security ?code|codigo de (?:seguridad|seguranca)|code de securite|cryptogramme(?: visuel)?|(?:karten)?prufnummer|prufziffer|sicherheitscode|codice di sicurezza|guvenlik kodu|kode keamanan)(?![a-z])";
/** The code on the label's own line, or on the next one. */
const LABELLED_CODE = new RegExp(`${CODE_LABEL}(?:[^\\n]{0,30}?|[^\\n\\d]{0,10}\\n\\s{0,10})(?<!\\d)\\d{3,4}(?!\\d)`);

/** As much as a whole submission may hold in one field, so padding in front doesn't push the details past the check. */
const MAX_CHARS = 100_000;

/** Lower case, without accents or invisible characters, full-width digits made plain. Lines are kept. */
const plain = (text: string) =>
  text
    .slice(0, MAX_CHARS)
    .normalize("NFKD")
    .replace(/[\p{M}\u00ad\u200b-\u200f\u2060\ufeff]/gu, "")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[^\S\n]+/g, " ")
    .toLowerCase();

/** The check digit every card number ends with. One in ten other numbers passes by chance. */
function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const digit = Number(digits[digits.length - 1 - i]);
    sum += i % 2 === 0 ? digit : digit > 4 ? digit * 2 - 9 : digit * 2;
  }
  return sum % 10 === 0;
}

const isCard = (digits: string) => CARD.test(digits) && luhn(digits);

/** Whether text has a card number in it, written with or without gaps, or next to other numbers ("4111 … 1111 12/30"). */
function cardNumberIn(text: string): boolean {
  for (const [run] of text.matchAll(DIGIT_RUN)) {
    const groups = run.split(/[ .-]/);
    for (let start = 0; start < groups.length; start++) {
      let digits = "";
      for (let end = start; end < groups.length && digits.length < 19; end++) {
        digits += groups[end];
        if (isCard(digits)) return true;
      }
    }
  }
  return false;
}

/** `cardCvv` and `card_cvv` as words, so a field's name can label its value. */
const words = (name: string) => name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");

const line = (name: string, value: string | string[]) => plain(`${words(name)}: ${[value].flat().join("\n")}`);

/** Whether one field's value has a card number or a labelled security code in it: what the admin console hides. */
export function showsCardDetails(name: string, value: string | string[]): boolean {
  const text = line(name, value);
  return cardNumberIn(text) || LABELLED_CODE.test(text);
}

/** Whether a message carries a full card number and its security code, in one field or across several. */
export function cardDetails({ fields, special }: { fields: Record<string, string | string[]>; special: Record<string, string | undefined> }): boolean {
  const lines = [["subject", special._subject ?? ""] as const, ...Object.entries(fields)].map(([name, value]) => line(name, value));
  return lines.some((text) => LABELLED_CODE.test(text)) && lines.some(cardNumberIn);
}
