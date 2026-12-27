/**
 * Plus addressing: `kim+folio@gmail.com` lands in `kim@gmail.com`'s inbox, so whoever owns the base
 * address owns every `+tag` variant too. Never the other way round: owning a tagged address proves
 * nothing about the base one.
 */

/** `Kim+Folio@Gmail.com` → `kim@gmail.com`. Addresses without a tag come back lowercased. */
export function plusBase(email: string): string {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf("@");
  if (at <= 0) return lower;
  const plus = lower.indexOf("+");
  return plus > 0 && plus < at ? lower.slice(0, plus) + lower.slice(at) : lower;
}

/** Gmail ignores dots in the name part, and googlemail.com is the same service. */
const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * The inbox an address lands in, for counting and limiting only: lowercased, without a `+tag` or trailing
 * dots on the domain (`gmail.com.` is gmail.com), and for Gmail without dots and on gmail.com. Mail is
 * still sent to the address exactly as it was typed.
 * In Dec 2026 one attacker sent ~940 confirmation emails to three Gmail inboxes, each through ~310
 * `+tag` spellings, so limits keyed on the exact address never fired.
 * The migration that backfills `forms.owner_inbox` does the same in SQL: keep the two in step.
 *
 * What it can't see: catch-all domains (anything@yourname.dev), and providers whose subaddresses look
 * different (anything@user.fastmail.com, kim-tag@ on some hosts) all count as separate inboxes. The
 * hourly limit on new endpoints across the instance is what bounds those.
 */
export function inboxKey(email: string): string {
  const base = plusBase(email);
  const at = base.lastIndexOf("@");
  if (at <= 0) return base;
  const local = base.slice(0, at);
  const domain = base.slice(at + 1).replace(/\.+$/, "");
  if (!GMAIL_DOMAINS.has(domain)) return `${local}@${domain}`;
  const name = local.replaceAll(".", "");
  return name ? `${name}@gmail.com` : `${local}@${domain}`;
}

/**
 * The inbox an owner of `email` is sure to own: its inboxKey(), or null when owning `email` doesn't prove
 * that. A Gmail address owns all of its inbox's spellings (Google delivers every dot and +tag to it), and
 * an untagged address on any domain owns its +tags and trailing-dot spellings. A tagged address elsewhere
 * proves only itself: on some domains `kim+a@` is a mailbox of its own, not kim's.
 */
export function ownedInbox(email: string): string | null {
  const lower = email.trim().toLowerCase();
  const key = inboxKey(lower);
  return key.endsWith("@gmail.com") || plusBase(lower) === lower ? key : null;
}

/** True when mail to `address` reaches the owner of `owner`: the same address, or a `+tag` of it. */
export function reachesInboxOf(address: string, owner: string): boolean {
  const o = owner.trim().toLowerCase();
  const a = address.trim().toLowerCase();
  if (a === o) return true;
  // A tagged owner address doesn't own its siblings: kim+a@ can't claim kim+b@.
  return plusBase(o) === o && plusBase(a) === o;
}

/**
 * Where the tagged variants of `email` sort, from the first up to but not including the second ("," follows
 * "+"). Other domains' `kim+…` sort there too, so the caller checks each. A range rather than LIKE, which D1
 * refuses for a pattern over 50 bytes. Null for an address that's already tagged.
 */
export function plusVariantsRange(email: string): [string, string] | null {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf("@");
  if (at <= 0 || plusBase(lower) !== lower) return null;
  return [`${lower.slice(0, at)}+`, `${lower.slice(0, at)},`];
}

/** Reserved for docs and testing (RFC 2606, 6761, 6762, 8375), so no mail can ever be delivered there. */
const RESERVED_DOMAINS = ["example.com", "example.net", "example.org"];
const RESERVED_TLDS = ["example", "invalid", "localhost", "test", "local", "internal", "home.arpa"];

/** The reserved domain an address is under, or null when mail to it could be delivered. */
export function undeliverableDomain(email: string): string | null {
  const domain = email.split("@")[1]?.trim().toLowerCase().replace(/\.+$/, "");
  if (!domain) return null;
  const reserved = RESERVED_DOMAINS.find((d) => domain === d || domain.endsWith(`.${d}`));
  if (reserved) return reserved;
  const tld = RESERVED_TLDS.find((t) => domain === t || domain.endsWith(`.${t}`));
  return tld ? `.${tld}` : null;
}

/**
 * The address is on this instance's own domain (or a subdomain of it): nobody outside can own it, so it
 * never owns an email endpoint. A probe tried test@sendm8.com (Dec 2026) to see whether sendm8 would
 * email its own domain on a stranger's say-so.
 */
export function ownDomain(email: string | null | undefined, appUrl: string): boolean {
  const domain = email?.split("@")[1]?.trim().toLowerCase().replace(/\.+$/, "");
  if (!domain) return false;
  const host = new URL(appUrl).hostname.toLowerCase();
  const apex = host.replace(/^(www|app)\./, "");
  return [host, apex].some((d) => domain === d || domain.endsWith(`.${d}`));
}
