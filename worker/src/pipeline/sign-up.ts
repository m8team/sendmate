import { inboxKey } from "../lib/email-address";
import { isEmail } from "./deliver";
import { SubmitError } from "./errors";
import type { ParsedSubmission } from "./parse";
import { disposableDomain, fieldNameKey, sensitiveFieldName } from "./spam";

/**
 * What a list keeps from a sign-up. The address, a name and a few extra fields, each cut to size: a sign-up
 * row is small by design (limits.ts sizes the per-list caps on it), and nothing here is ever emailed.
 */
export interface SignUp {
  /** As typed, trimmed. */
  email: string;
  /** inboxKey(email): what makes two spellings of one inbox the same subscriber. */
  inbox: string;
  name: string | null;
  fields: Record<string, string>;
  /** The `_consent` text the page sent: what the person agreed to. */
  consent: string | null;
  /** Password-like fields the page sent, by name (lower case, letters and digits). Their values are never read or kept. */
  refused: string[];
}

export const MAX_NAME_LENGTH = 200;
export const MAX_EXTRA_FIELDS = 10;
export const MAX_EXTRA_VALUE_LENGTH = 500;
export const MAX_CONSENT_LENGTH = 1_000;
export const MAX_SOURCE_LENGTH = 500;

/** `email` and `name` in any case, so a pasted Mailchimp-style form (`EMAIL`) works as it is. */
const fieldNamed = (parsed: ParsedSubmission, name: string): string | undefined => {
  const key = Object.keys(parsed.fields).find((k) => k.toLowerCase() === name);
  if (key === undefined) return undefined;
  const value = parsed.fields[key];
  return (Array.isArray(value) ? value[0] : value)?.trim();
};

/** Plain text on one line: no control characters, cut to `max` characters. */
const clean = (value: string, max: number) =>
  Array.from(value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim())
    .slice(0, max)
    .join("")
    .trim();

/** The address a sign-up gave, lowercased for lookups, or null when it isn't an address. */
export function signUpEmail(parsed: ParsedSubmission): string | null {
  const email = fieldNamed(parsed, "email");
  return email && isEmail(email) ? email.toLowerCase() : null;
}

/** A problem with the `email` field, shaped like the submit endpoint's field errors. */
function emailError(code: string, message: string, params: Record<string, string> = {}) {
  return new SubmitError(422, "invalid_fields", message, [{ field: "email", code, message }], params);
}

/**
 * Reads a sign-up from a parsed post, or throws a SubmitError naming the field at fault. `email` is required
 * and must be an address someone keeps (throwaway providers are refused: anyone can read those inboxes).
 * Fields that look like they ask for a password or a card number are never kept.
 */
export function readSignUp(parsed: ParsedSubmission): SignUp {
  const typed = fieldNamed(parsed, "email");
  if (!typed) throw emailError("email_required", "Enter your email address.");
  if (!isEmail(typed)) throw emailError("invalid_email", "Enter a valid email address.");
  const throwaway = disposableDomain(typed);
  if (throwaway) throw emailError("disposable_email", `Please use an address you'll keep: ${throwaway} addresses are temporary.`, { domain: throwaway });

  const fields: Record<string, string> = {};
  const refused: string[] = [];
  for (const [key, value] of Object.entries(parsed.fields)) {
    // What a password-like field held is never read: only that the page asked for it is noted.
    if (sensitiveFieldName(key)) {
      const named = fieldNameKey(key);
      if (!refused.includes(named)) refused.push(named);
      continue;
    }
    if (Object.keys(fields).length >= MAX_EXTRA_FIELDS) continue;
    const lower = key.toLowerCase();
    if (lower === "email" || lower === "name") continue;
    const text = clean([value].flat().join(", "), MAX_EXTRA_VALUE_LENGTH);
    if (text) fields[key] = text;
  }
  const name = clean(fieldNamed(parsed, "name") ?? "", MAX_NAME_LENGTH);
  const consent = clean(parsed.special._consent ?? "", MAX_CONSENT_LENGTH);
  return { email: typed, inbox: inboxKey(typed), name: name || null, fields, consent: consent || null, refused };
}
