/**
 * The inbox an address lands in, for grouping and filtering in the admin console: lowercased, without a
 * `+tag`, and for Gmail without dots (Gmail ignores them, and googlemail.com is the same service).
 * `Kim.Lee+x7@googlemail.com` → `kimlee@gmail.com`.
 *
 * Only for looking at data. Deciding who owns a form uses lib/email-address.ts, which is stricter.
 * The harden-no-account-forms branch adds a stored `forms.owner_inbox` key; once both are merged,
 * this helper and its SQL twin should be replaced by that column (same rules, or this one's
 * Gmail-dot rule moved there).
 */
const GMAIL = ["gmail.com", "googlemail.com"];

export function inboxKey(email: string): string {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf("@");
  if (at <= 0) return lower;
  let local = lower.slice(0, at);
  let domain = lower.slice(at + 1);
  const plus = local.indexOf("+");
  if (plus > 0) local = local.slice(0, plus);
  if (GMAIL.includes(domain)) {
    local = local.replaceAll(".", "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}

/**
 * The same key as a SQL expression over `column`, which must already be lowercased (a plain column or
 * a CTE output, since it's repeated). Splits at the first "@", which is the last for any address we store.
 */
export function inboxKeySql(column: string): string {
  const local = `substr(${column}, 1, instr(${column}, '@') - 1)`;
  const domain = `substr(${column}, instr(${column}, '@') + 1)`;
  const base = `(CASE WHEN instr(${local}, '+') > 1 THEN substr(${local}, 1, instr(${local}, '+') - 1) ELSE ${local} END)`;
  return `(CASE WHEN instr(${column}, '@') <= 1 THEN ${column}
    WHEN ${domain} IN ('gmail.com', 'googlemail.com') THEN replace(${base}, '.', '') || '@gmail.com'
    ELSE ${base} || '@' || ${domain} END)`;
}

/** The domain part of an address, lowercased. */
export const emailDomain = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase();
