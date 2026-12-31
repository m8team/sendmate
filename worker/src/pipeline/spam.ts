import { DISPOSABLE_LIST } from "./disposable-domains";
import type { FormSettings, SpamReason, SubmissionStatus } from "@sendm8/shared";
import type { ParsedSubmission } from "./parse";
import { CARD_DETAILS, cardDetails } from "./card-details";
import { WALLET_ADDRESS, walletAddress } from "./wallet-address";
import { cryptoLure } from "./crypto-lure";
import { PHISHING_LURE, phishingLure } from "./phishing-lure";

export interface SpamVerdict {
  status: SubmissionStatus;
  score: number;
  reasons: SpamReason[];
  /**
   * Honeypot hits are near-certain bots: pretend success and don't store them,
   * so they never cost a D1 write.
   */
  drop: boolean;
}

/**
 * Field names that suggest a form is harvesting credentials or card details.
 * Names are normalised (lowercase, separators removed) before matching.
 */
const PHISHING_FIELDS = new Set([
  "password",
  "passwd",
  "pwd",
  "userpassword",
  "currentpassword",
  "cvv",
  "cvc",
  "cvv2",
  "cardnumber",
  "ccnumber",
  "ccnum",
  "creditcard",
  "creditcardnumber",
  "cardcvv",
  "ssn",
  "socialsecuritynumber",
  "seedphrase",
  "recoveryphrase",
  "secretphrase",
  "mnemonic",
  "privatekey",
  "walletphrase",
]);

const SPAM_PHRASES = [
  /\bcasino\b/i,
  /\bviagra\b|\bcialis\b/i,
  /\bseo (services?|agency|expert)\b/i,
  /\bbacklinks?\b/i,
  /\bguest post(ing)?\b/i,
  /\b(crypto|bitcoin|forex) (investment|trading|profit)/i,
  /\bescorts?\b|\bporn\b/i,
  /\bbuy (followers|likes|reviews)\b/i,
  /\bpayday loans?\b/i,
];

const URL_PATTERN = /\bhttps?:\/\/|\bwww\./gi;

/** +7 999 000-00-00, the "fill every field" placeholder a probing bot uses, in any common formatting. */
const PLACEHOLDER_PHONE = /^\+?\s*7[\s.-]*\(?\s*999\s*\)?[\s.-]*000[\s.-]*00[\s.-]*00$/;

const BARE_URL = /^\s*https?:\/\/\S+\s*$/i;

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url.trim()).hostname;
  } catch {
    return null;
  }
}

/**
 * Whether a value is nothing but an address on the site the form was sent from. Forms often add a hidden
 * field with the page's own address, and it isn't a link anyone is promoting (a St Petersburg form, Dec 2026).
 * The page the browser names is the sender's claim, so this only ever spares a value from counting against
 * the message; it's no sign that the message is genuine.
 */
export function ownPageAddress(value: string, referrer: string | null | undefined): boolean {
  const pageHost = hostOf(referrer);
  return pageHost !== null && BARE_URL.test(value) && hostOf(value) === pageHost;
}

/** "Kozey - Braun": a company name made of two surnames, as fake-data generators (Faker) write them. */
const GENERATED_COMPANY = /^[A-Z][a-z]+ - [A-Z][a-z]+$/;
const COMPANY_FIELD = /company|organi[sz]ation|business/i;

/** Field names forms use for the sender's name, in a few languages. */
export const NAME_FIELD = /^(full[ _-]?)?name$|^(first|last)[ _-]?name$|^(your[ _-]?)?name$|^naam$|^nombre$|^nom$|^navn$|^namn$|^имя$/i;

/**
 * Fingerprints of one form-filling tool. It reached eight forms 39 times in Nov-Dec 2026, mostly as
 * "RobertLiark" from "google" asking "I wanted to know your price" in a new language each time, and 23
 * were delivered: the leads are short structured answers, so the AI check spared them, and going by the
 * sender's address stopped working when the address changed. The same tool carries link spam ("earn
 * $50,000,000 per month") under names like "JeremyAlery". What it types into each kind of field doesn't change:
 *
 * - company: a bare big-brand name, usually lowercase "google".
 * - name: a common first name with a few random letters run on, "Robertkat", "ThomasLierb".
 * - phone: nine digits from a template that only makes eight numbers.
 * - address: a pronounceable consonant-vowel string and three digits at Gmail, "axiyozoloci051".
 *
 * In 2,832 stored submissions the company, name and phone signs matched nothing genuine. The address shape
 * also matched a real applicant, so it never counts on its own. On a form with only a topic, an email and a
 * message that leaves nothing to go by, except that the same address was caught elsewhere (bot-senders.ts).
 */
const BRAND_COMPANIES = new Set(["google", "apple", "aliexpress", "amazon", "microsoft", "facebook", "walmart", "wallmart"]);
const BOT_FIRST_NAMES =
  "robert james michael william david richard joseph thomas charles daniel matthew anthony donald steven stephen andrew joshua kenneth kevin brian george " +
  "edward ronald timothy jason jeffrey jacob nicholas jonathan larry justin scott brandon benjamin samuel gregory raymond patrick dennis jerry tyler aaron " +
  "henry douglas nathan peter walter harold jeremy keith roger gerald terry arthur lawrence bryan billy albert bruce willie wayne ralph eugene randy vincent " +
  "russell louis philip bobby johnny bradley enrique clinton travis marcus martin calvin curtis leonard stanley howard ernest melvin lester clifford darrell " +
  "alfred hector shawn craig derek glenn isaac oscar victor wesley marvin norman rodney ronnie tommy jimmy eddie danny harry barry edwin";
const RUN_TOGETHER_NAME = new RegExp(`^(${BOT_FIRST_NAMES.split(" ").join("|")})([a-z]{2,7})$`, "i");
/** What real names add to a first name: Robertson, Roberta, Martinez, Nathaniel, Josephine, Philippa. */
const NAME_ENDINGS = new Set(
  ("s son sons sson sen ton on a o e i y ie ia io ina ine ini ita ito ius us is as es os na ne la le lle ah ez ova ov off man mann " +
    "iel lin el kin pa pe ta tte de by ee worth more elli").split(" "),
);
const TEMPLATE_PHONE = /^(54|11)(54|11)37(54|11)1$/;
const GENERATED_GMAIL = /^[aeiou]?(?:[bcdfghjklmnpqrstvwxyz][aeiou]){4,6}[bcdfghjklmnpqrstvwxyz]?\d{3}@gmail\.com$/;

/** Whether an address has the shape the tool makes up. A few real ones do too, so it's never proof on its own. */
export const generatedAddress = (email: string) => GENERATED_GMAIL.test(email.toLowerCase());

/** Which of the tool's fingerprints a submission carries, in a fixed order: company, name, phone, address. */
export function botLeadSigns(fields: ParsedSubmission["fields"]): string[] {
  const entries = Object.entries(fields).flatMap(([key, value]) => [value].flat().map((v) => [key.trim(), v.trim()] as const));
  const runTogether = (name: string) => {
    const match = RUN_TOGETHER_NAME.exec(name);
    return match !== null && !NAME_ENDINGS.has(match[2]!.toLowerCase());
  };
  return [
    entries.some(([key, value]) => COMPANY_FIELD.test(key) && BRAND_COMPANIES.has(value.toLowerCase())) && "company",
    entries.some(([key, value]) => NAME_FIELD.test(key) && runTogether(value)) && "name",
    entries.some(([, value]) => TEMPLATE_PHONE.test(value)) && "phone",
    entries.some(([, value]) => generatedAddress(value)) && "address",
  ].filter((sign): sign is string => Boolean(sign));
}

/**
 * The "your item sold, verify to get paid" scam that marketplace sellers get. A group tested it through
 * sendm8 into their own inbox (20 Nov 2026), and the AI check was down, so nothing caught it. It needs all
 * parts: a link, and a payment or shipping lure with a marketplace (in the text, the subject or the reply-to
 * domain), or two different lures (some copies name no marketplace at all). A buyer asking about a Vinted
 * listing has no lure; a customer asking about a shipping label has only one.
 */
const MARKETPLACE = /\b(vinted|poshmark|depop|etsy|ebay|olx|marktplaats|wallapop|leboncoin|kleinanzeigen|mercari|subito|facebook marketplace)\b/i;
const PAYMENT_LURES = [
  /\b(funds?|payment|money)\b.{0,40}\b(reserved|on hold|pending|held|waiting|released?)\b/i,
  /\bpending balance\b/i,
  /\bshipping label\b/i,
  /\b(verify|confirm|complete)\b.{0,30}\b(profile|account|identity|details|card)\b|\bprofile check\b/i,
  /\breceive (your )?(payment|funds|money)\b|\bsold and (is )?paid\b/i,
];

/**
 * Throwaway inbox providers. Someone with a real question rarely writes from one, and bots often do.
 * It's a nudge, not a verdict: on its own it never reaches the spam line. For form owners it's a hard
 * stop (see submit.ts): anyone can read a public inbox, so confirming one proves nothing.
 * These are our own additions to the maintained list in disposable-domains.ts.
 */
const DISPOSABLE_DOMAINS = new Set([
  // Nodemailer's test SMTP service: mail is caught for the sender to inspect and never reaches a person.
  "ethereal.email",
  "10minutemail.com",
  "20minutemail.com",
  "burnermail.io",
  "dispostable.com",
  "emailondeck.com",
  "fakeinbox.com",
  "getairmail.com",
  "getnada.com",
  "dropmail.me",
  "emailfake.com",
  "grr.la",
  "guerrillamail.biz",
  "guerrillamail.com",
  "guerrillamail.de",
  "guerrillamail.info",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "harakirimail.com",
  "inboxbear.com",
  "incognitomail.com",
  "jetable.org",
  "mailcatch.com",
  "maildrop.cc",
  "mailinator.com",
  "mail.tm",
  "mailnesia.com",
  "mintemail.com",
  "mohmal.com",
  "moakt.com",
  "mytemp.email",
  "pokemail.net",
  "sharklasers.com",
  "spam4.me",
  "spamgourmet.com",
  "tempr.email",
  "temp-mail.io",
  "temp-mail.org",
  "tempail.com",
  "tempmail.com",
  "tempmailo.com",
  "throwawaymail.com",
  "trashmail.com",
  "trashmail.de",
  "yopmail.com",
  "yopmail.fr",
  // A script opened forms with these on 26 Dec 2026. Each is a temp-mail service, or a domain one hands out.
  "autonknowme.com",
  // Only this host: dhc.house itself is somebody's own site, with ordinary mail.
  "disposable.dhc.house",
  "gtemp.biz.id",
  "jmaie.com",
  "nesiamail.my.id",
  "smail.pw",
  "tetono.com",
  "yaoi.web.id",
]);

/**
 * The big throwaway providers each run many domains (Guerrilla Mail alone has a dozen, and a new one
 * got past the list), so a domain with a label that starts with one of their names is treated as
 * theirs. Starting, not containing: a real company called "nottempmail" isn't caught.
 */
const DISPOSABLE_BRANDS = ["guerrillamail", "sharklasers", "mailinator", "yopmail", "10minutemail", "tempmail", "temp-mail", "trashmail", "throwawaymail", "fakeinbox", "getnada", "dispostable"];

/**
 * Domains the lists would catch, by name or through their parent, that we treat as real owners.
 * agent.qq.com is Tencent's inbox for a person's own AI agent: private to them, like mail.grokbot.com,
 * and owners use it for live sites. amail.autonknowme.com holds permanent mailboxes behind a password;
 * the same company's 24-hour inboxes are on autonknowme.com itself.
 */
const NOT_DISPOSABLE = new Set(["agent.qq.com", "amail.autonknowme.com"]);

/** The maintained list, as a set, built on first use so cold starts that never check an address don't pay for it. */
let maintained: Set<string> | undefined;

/** The throwaway provider behind an address, or null. Subdomains count (inbox.mailinator.com). */
export function disposableDomain(email: string | null | undefined): string | null {
  const domain = email?.split("@")[1]?.trim().toLowerCase().replace(/\.+$/, "");
  if (!domain) return null;
  maintained ??= new Set(DISPOSABLE_LIST.split("\n"));
  // The domain itself, then each parent: inbox.mailinator.com → mailinator.com. Never the bare TLD.
  const labels = domain.split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const candidate = labels.slice(i).join(".");
    if (NOT_DISPOSABLE.has(candidate)) return null;
    if (DISPOSABLE_DOMAINS.has(candidate) || maintained.has(candidate)) return candidate;
  }
  return domain.split(".").some((label) => DISPOSABLE_BRANDS.some((brand) => label.startsWith(brand))) ? domain : null;
}

/**
 * Keyboard mash ("asdkjhasdkjh"), as opposed to writing. Deliberately shy: it only judges longer,
 * mostly-Latin, mixed-case text, so other alphabets, short notes and SHOUTING acronyms are left alone.
 */
export function looksLikeGibberish(text: string): boolean {
  const trimmed = text.trim();
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  const solid = trimmed.replace(/\s/g, "");
  if (letters.length < 12 || letters.length / solid.length < 0.8) return false;
  if (letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6) return false;

  const lower = letters.toLowerCase();
  const vowelRatio = (lower.match(/[aeiouy]/g)?.length ?? 0) / lower.length;
  const longestConsonantRun = Math.max(...(lower.match(/[^aeiouy]+/g) ?? [""]).map((run) => run.length));
  const words = trimmed.split(/\s+/);
  // Barely any vowels at all: no language reads like that.
  if (vowelRatio < 0.2) return true;

  // Consonant runs only count against all-lowercase text, the way mash is typed. Capitalised
  // compounds in other languages (German "Rechtsschutzversicherung") have the same shape and are real.
  if (letters !== letters.toLowerCase()) return false;
  if (vowelRatio < 0.3 && longestConsonantRun >= 6) return true;
  return words.length === 1 && letters.length >= 15 && longestConsonantRun >= 6 && vowelRatio < 0.4;
}

/** The address the submitter gave, from `_replyto` or an `email` field. */
export function submitterEmail(parsed: Pick<ParsedSubmission, "fields" | "special">): string | null {
  const candidate = parsed.special._replyto ?? parsed.fields.email;
  const value = (Array.isArray(candidate) ? candidate[0] : candidate)?.trim().toLowerCase();
  return value && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? value : null;
}

/** A browser sent this, rather than a script. Any mainstream engine token will do. */
export const fromBrowser = (userAgent: string | null | undefined) => /Mozilla|AppleWebKit|Gecko|Chrome|Safari|Firefox|Edg|OPR|Opera/i.test(userAgent ?? "");

const normalise = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** True for a field name that asks for a password, card number, seed phrase or the like. */
export const sensitiveFieldName = (name: string) => PHISHING_FIELDS.has(normalise(name));

/** A field name as the checks here compare it: lower case, letters and digits only. */
export const fieldNameKey = normalise;

// Names a sign-up form has little reason to ask for: one-time codes, security answers, identity and bank
// details. Not refused (a real form can have a field called "pin" for a postcode), only pointed out.
const WATCH_FIELD =
  /otp|onetime|passcode|passphrase|pincode|securitycode|verificationcode|authcode|2fa|twofactor|mfa|secret|securityanswer|securityquestion|mothersmaiden|nationalid|passport|driverslicen|taxid|iban|routingnumber|sortcode|accountnumber|bankaccount|cardholder|cardexp|expiry|wallet|apikey/;
const WATCH_EXACT = new Set(["pin", "pass", "bank", "card"]);

/**
 * True for a field name worth an operator's look on a sign-up list: it isn't one of the names that are
 * refused outright (sensitiveFieldName), but it asks for the kind of thing a phishing page collects.
 */
export function watchFieldName(name: string): boolean {
  const key = normalise(name);
  return WATCH_EXACT.has(key) || WATCH_FIELD.test(key);
}

/** At or above this, a submission goes to the spam folder instead of being delivered. */
export const SPAM_SCORE = 0.8;

/** Scores at or above this send browser submissions through the Turnstile challenge (when enabled). */
export const SUSPICIOUS_SCORE = 0.35;

export interface RequestSignals {
  /** The page the form was on, if the browser sent one. */
  referrer?: string | null;
  userAgent?: string | null;
  /** The form's owner says their server or app posts to it (FormSettings.serverPosts), so no browser is expected. */
  serverPosts?: boolean;
  /** The form-filling bot wrote from this address on another form (pipeline/bot-senders.ts). */
  botSender?: boolean;
}

export function assessSpam(parsed: ParsedSubmission, settings: FormSettings, opts: { reviewed?: boolean; /** A no-account endpoint that is new or unconfirmed (isNewEndpoint). */ newEndpoint?: boolean } & RequestSignals = {}): SpamVerdict {
  const { fields, special } = parsed;

  // 1. Honeypots: the standard names plus the form's custom field.
  if (special._gotcha?.trim() || special._honeypot?.trim()) {
    return { status: "spam", score: 1, reasons: ["honeypot"], drop: true };
  }
  if (settings.honeypotField) {
    const value = fields[settings.honeypotField];
    delete fields[settings.honeypotField];
    const filled = Array.isArray(value) ? value.some((v) => v.trim()) : Boolean(value?.trim());
    if (filled) return { status: "spam", score: 1, reasons: ["honeypot"], drop: true };
  }

  // 2. Credential harvesting: hold, never notify.
  // Forms an admin has reviewed (e.g. a legitimate account-recovery form) skip this check.
  const phishingField = opts.reviewed ? undefined : Object.keys(fields).find((name) => PHISHING_FIELDS.has(normalise(name)));
  if (phishingField) {
    return { status: "held", score: 0, reasons: [`sensitive_field:${phishingField}`], drop: false };
  }

  // The same details written into the message itself, which a kit's server does to get past the names above.
  if (!opts.reviewed && cardDetails(parsed)) {
    return { status: "held", score: 0, reasons: [CARD_DETAILS], drop: false };
  }

  // The other way round: a message that is itself the phishing, sent to whoever the address belongs to.
  // Only on a new no-account endpoint, which anyone can open for anyone, and where the AI check never bins.
  if (opts.newEndpoint && !opts.reviewed && (phishingLure(parsed) || cryptoLure(parsed))) {
    return { status: "held", score: 0, reasons: [PHISHING_LURE], drop: false };
  }
  // And one that says where to send crypto, link or no link.
  if (opts.newEndpoint && !opts.reviewed && walletAddress(parsed)) {
    return { status: "held", score: 0, reasons: [WALLET_ADDRESS], drop: false };
  }

  // 3. Heuristics. Deliberately conservative: spam is stored and reviewable, false positives are not lost.
  const values = Object.values(fields).flat();
  const text = values.join("\n");
  const reasons: SpamReason[] = [];
  let score = 0;

  const urlCount = text.match(URL_PATTERN)?.length ?? 0;
  if (urlCount >= 3) {
    score += 0.35;
    reasons.push(`links:${urlCount}`);
  }
  if (urlCount >= 6) score += 0.3;

  if (/\[url=|\[\/url\]|<a\s+href=/i.test(text)) {
    score += 0.4;
    reasons.push("markup_links");
  }

  const phraseHits = SPAM_PHRASES.filter((pattern) => pattern.test(text)).length;
  if (phraseHits) {
    score += Math.min(0.5, phraseHits * 0.25);
    reasons.push(`phrases:${phraseHits}`);
  }

  const posingAs = [text, special._subject ?? "", special._replyto?.split("@")[1] ?? ""];
  const lures = PAYMENT_LURES.filter((pattern) => pattern.test(text)).length;
  if (urlCount > 0 && (lures >= 2 || (lures === 1 && posingAs.some((part) => MARKETPLACE.test(part))))) {
    score += 0.8;
    reasons.push("marketplace_phish");
  }

  // Two bots that kept reaching a real contact form until its owner reported them (Nov 2026): lead-gen
  // agencies writing from "*leadgen*" sending domains, and a probe that fills the Russian placeholder
  // number +7 999 000-00-00. Neither matched a genuine submission in the history when this was added.
  const senderDomain = submitterEmail(parsed)?.split("@")[1] ?? "";
  if (senderDomain.includes("leadgen")) {
    score += 0.8;
    reasons.push("leadgen_sender");
  }
  if (values.some((v) => PLACEHOLDER_PHONE.test(v.trim()))) {
    score += 0.8;
    reasons.push("placeholder_phone");
  }
  // Only a hint, not enough to bin on its own: it stops the AI check sparing the lead as a short
  // structured sign-up. It matched the two fake leads in the history and no genuine submission.
  if (Object.entries(fields).some(([key, value]) => COMPANY_FIELD.test(key) && typeof value === "string" && GENERATED_COMPANY.test(value.trim()))) {
    score += 0.2;
    reasons.push("generated_company");
  }

  // Two fingerprints, or the phone template, are the tool and nothing else. A lone brand or run-together
  // name is a hint like the one above: a real enquiry from someone at Google still reaches its owner.
  const botSigns = botLeadSigns(fields);
  if (botSigns.length >= 2 || botSigns.includes("phone")) {
    score += 0.8;
    reasons.push(`bot_lead:${botSigns.join("+")}`);
  } else if (botSigns[0] === "company" || botSigns[0] === "name") {
    score += 0.2;
    reasons.push(`bot_sign:${botSigns[0]}`);
  }

  // The same tool on a form with too few fields to show itself: its address gave it away on another one.
  if (opts.botSender) {
    score += 0.8;
    reasons.push("bot_sender");
  }

  // Next to a short message the page's own address is the longest value, so it isn't treated as the message.
  const longest = values.filter((v) => !ownPageAddress(v, opts.referrer)).reduce((a, b) => (b.length > a.length ? b : a), "");
  const urlOnly = Boolean(longest) && BARE_URL.test(longest);
  if (urlOnly) {
    score += 0.3;
    reasons.push("url_only_message");
  }

  const disposable = disposableDomain(submitterEmail(parsed));
  if (disposable) {
    score += 0.25;
    reasons.push(`disposable_email:${disposable}`);
  }

  // A URL's letters ("httpsnorthcityworkers…") read as keyboard mash, so only judge text.
  if (!urlOnly && looksLikeGibberish(longest)) {
    score += 0.3;
    reasons.push("gibberish");
  }

  // Posted by a script: no browser user agent and no page it came from. Plenty of legitimate
  // server-to-server posts look like this, so it's only ever a nudge, and none at all on a form whose
  // owner says their own server or app posts to it.
  if (!opts.serverPosts && !fromBrowser(opts.userAgent) && !opts.referrer) {
    score += 0.15;
    reasons.push("no_browser");
  }

  score = Math.min(1, Math.round(score * 100) / 100);
  return { status: score >= SPAM_SCORE ? "spam" : "ok", score, reasons, drop: false };
}
