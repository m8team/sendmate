import { inboxKey, ownDomain, ownedInbox, plusBase, undeliverableDomain } from "../lib/email-address";
import { disposableDomain } from "./spam";
import { ownsAddress, provenAddresses } from "./zero-signup";

/**
 * What a sign-in code for an address would do, decided the same way wherever it's asked: when the code is
 * requested, when it's used, and before a user is made from it.
 *
 * - `user`: an account signs in with this mailbox. The code goes to the account's own address and signs
 *   into that account.
 * - `new`: no account, but the address is one sendm8 knows and its owner confirmed (a verified address
 *   outside any account, by the same rule claiming goes by). Signing in makes the account, and claiming
 *   then moves its forms in. Also when someone's account has it as an extra address: the forms outside
 *   that account are still its owner's, and don't move there by themselves.
 * - `attached`: the address is a verified extra address on someone's account, and has nothing confirmed
 *   outside it. No code: a code would make a second account, and signing into theirs would hand a shared
 *   mailbox (info@) the key to a person's account. The owner gets a note instead, telling them to sign in
 *   the way they usually do.
 * - `none`: anything else. Nothing is sent.
 *
 * `email` is the address the code (or a decoy, pipeline/sign-in-code.ts) is stored under and sent to: the
 * account's own address when one signs in with this mailbox; for `new`, the confirmed spelling of this
 * mailbox when there is one; otherwise the address as typed, lowercased.
 */
export type CodeAccount =
  | { kind: "user"; email: string; userId: string }
  | { kind: "new"; email: string }
  | { kind: "attached"; email: string }
  | { kind: "none"; email: string };

/**
 * Whether two addresses are the same mailbox whichever one you start from: the same address, or spellings
 * ownedInbox() says are one inbox (Gmail's dots, googlemail.com and +tags; trailing dots). Stricter than
 * ownsAddress(), which also lets `kim@` own `kim+shop@`: that's enough to bring forms in, not to stand for
 * an account.
 */
export function sameMailbox(a: string, b: string): boolean {
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  return x === y || (ownedInbox(x) !== null && ownedInbox(x) === ownedInbox(y));
}

/** The plain form of a Gmail inbox (no dots, no tag) and its googlemail.com twin, where they differ from `email`. */
function otherSpellings(email: string): string[] {
  const inbox = ownedInbox(email);
  return inbox ? [inbox, inbox.replace(/@gmail\.com$/, "@googlemail.com")].filter((s) => s !== email) : [];
}

/**
 * Ranges on an email index that hold every spelling of a Gmail inbox (none for other addresses), as SQL and
 * its values from `?first` on. Gmail ignores dots, so a spelling of `kimsmith` starts with k, an optional dot,
 * i, an optional dot, m...: the first four letters with each choice of dots between them are 8 short prefixes,
 * each a narrow range on the index (a few rows, however many accounts there are). Which rows really are the
 * same inbox is decided in code (sameMailbox, ownsAddress). Spellings with two dots in a row aren't covered.
 */
function gmailSpellingRanges(email: string, first: number): { sql: string; values: string[] } {
  const inbox = ownedInbox(email);
  if (!inbox?.endsWith("@gmail.com")) return { sql: "", values: [] };
  const letters = inbox.slice(0, inbox.indexOf("@")).slice(0, 4);
  const prefixes: string[] = [];
  for (let dots = 0; dots < 1 << Math.max(0, letters.length - 1); dots++) {
    prefixes.push([...letters].map((c, i) => (i > 0 && dots & (1 << (i - 1)) ? `.${c}` : c)).join(""));
  }
  const after = (prefix: string) => prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
  return {
    sql: prefixes.map((_, i) => ` OR (email >= ?${first + 2 * i} AND email < ?${first + 2 * i + 1})`).join(""),
    values: prefixes.flatMap((p) => [p, after(p)]),
  };
}

/**
 * The account a mailbox signs in to: a user whose own email is this address, or another spelling of the same
 * Gmail inbox (dots, googlemail.com, a +tag), so a code can't make a second account for one Gmail inbox. Only
 * spellings that sameMailbox() accepts, so owning `kim@` never reaches the account of `kim+shop@` on a host
 * where that's a mailbox of its own. The exact address wins over another spelling. Other spellings are found
 * through gmailSpellingRanges, and through the forms an account holds for this inbox.
 */
export async function accountUser(env: Env, email: string): Promise<{ id: string; email: string; emailVerified: boolean } | null> {
  const typed = email.trim().toLowerCase();
  const inbox = ownedInbox(typed);
  const spellings = [typed, ...otherSpellings(typed)];
  const marks = spellings.map((_, i) => `?${i + 2}`).join(",");
  const ranges = gmailSpellingRanges(typed, spellings.length + 2);
  const { results } = await env.DB.prepare(
    `SELECT id, email, email_verified AS verified FROM user
     WHERE email IN (${marks}) OR id IN (SELECT user_id FROM forms WHERE owner_inbox = ?1 AND user_id IS NOT NULL)${ranges.sql}`,
  )
    .bind(inbox, ...spellings, ...ranges.values)
    .all<{ id: string; email: string; verified: number }>();
  const match = results.find((u) => u.email === typed) ?? results.find((u) => sameMailbox(u.email, typed));
  return match ? { id: match.id, email: match.email, emailVerified: Boolean(match.verified) } : null;
}

/**
 * The verified addresses owning `email` proves, on accounts or not: the address itself, its +tags when it
 * has none, and for Gmail every spelling of its inbox (gmailSpellingRanges, and those with a form under it).
 * Decided by ownsAddress(), as claiming is.
 */
async function provenVerifiedAddresses(env: Env, email: string): Promise<{ email: string; userId: string | null }[]> {
  const proven = provenAddresses([email]);
  if (proven.emails.length === 0) return [];
  const untagged = plusBase(email) === email;
  const local = email.slice(0, email.lastIndexOf("@"));
  // `kim+…@` sorts between "kim+" and "kim," ("," follows "+"), so the +tags are a range on the email index.
  const ranges = gmailSpellingRanges(email, 7);
  const { results } = await env.DB.prepare(
    `SELECT email, user_id AS userId FROM email_addresses
     WHERE verified_at IS NOT NULL
       AND (email IN (?1, ?5, ?6) OR (email >= ?2 AND email < ?3) OR email IN (SELECT owner_email FROM forms WHERE owner_inbox = ?4)${ranges.sql})`,
  )
    .bind(email, untagged ? `${local}+` : "", untagged ? `${local},` : "", proven.inboxes[0] ?? null, ...[...otherSpellings(email), null, null].slice(0, 2), ...ranges.values)
    .all<{ email: string; userId: string | null }>();
  return results.filter((row) => ownsAddress(proven, row.email, inboxKey(row.email)));
}

/** What a sign-in code for `typed` would do (see CodeAccount). */
export async function codeAccount(env: Env, typed: string): Promise<CodeAccount> {
  const email = typed.trim().toLowerCase();
  // Nobody can be shown to own a throwaway or reserved address, nor one on this instance's own domain.
  if (disposableDomain(email) || undeliverableDomain(email) || ownDomain(email, env.APP_URL)) return { kind: "none", email };

  const user = await accountUser(env, email);
  if (user) {
    // An account whose email nobody has verified (a GitHub sign-in with an unverified address) isn't one a
    // code signs into: Better Auth would strip its sign-ins to hand it over, and that's not ours to decide here.
    return user.emailVerified ? { kind: "user", email: user.email, userId: user.id } : { kind: "none", email: user.email };
  }

  const verified = await provenVerifiedAddresses(env, email);
  const unowned = verified.filter((a) => a.userId === null);
  if (unowned.length === 0) return { kind: verified.some((a) => sameMailbox(a.email, email)) ? "attached" : "none", email };
  // The new account takes the spelling its owner confirmed, when one is this same mailbox, so nobody picks
  // the spelling of someone else's account by asking with an odd one. Typed, plain, then first: the same
  // answer for the same rows. Owning `kim@` through a confirmed `kim+shop@` (not the same mailbox) keeps `kim@`.
  const inbox = ownedInbox(email);
  const same = unowned.filter((a) => sameMailbox(a.email, email)).sort((a, b) => (a.email < b.email ? -1 : 1));
  const confirmed = same.find((a) => a.email === email) ?? same.find((a) => a.email === inbox) ?? same[0];
  return { kind: "new", email: confirmed?.email ?? email };
}
