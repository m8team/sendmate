import type { Locale } from "@sendm8/shared/i18n";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { channels, emailAddresses, forms } from "../db/schema";
import type { UnsubscribeKind } from "../lib/unsubscribe-link";
import { decryptJson } from "../lib/secrets";
import type { EmailChannelConfig } from "./deliver";
import { addressKinds, askedAgain, declineAddress, stoppedKinds, type StoppedKinds } from "./zero-signup";

type Address = typeof emailAddresses.$inferSelect;
/** The links that act for an address (the others act for one form's channel, or one list). */
type AddressKind = Extract<UnsubscribeKind, "notifications" | "confirmation">;

/**
 * What an unsubscribe link does for this address:
 *
 * - `decline`: "Not me", for a confirmation link while nobody has confirmed or claimed the address. Its
 *   forms stop for good and what waited for it is deleted, as on the confirm page. Also for a confirmed
 *   address that was asked again (`askedAgain`: a list opened under an address confirmed for its form, or
 *   the other way round): then the link is about that second one, and only what still waits stops. It
 *   stays "decline" afterwards, so pressing the link twice never goes on to stop the emails they do want.
 * - `stop_emails`: turns off every email channel that sends to the address, on the forms it gets email for.
 *   Submissions are still stored, chat and webhook channels carry on, and the owner can turn the channels
 *   back on in the dashboard. For a notification or digest link; and for a confirmation link once the
 *   address is confirmed, since confirmation emails have stopped by then and these are what followed them.
 *   For an address outside an account whose forms are all lists, what followed is the lists' daily summary,
 *   so that is what stops (the list's notifyMode goes "off"; signing in turns it back on).
 */
export function unsubscribeAction(kind: AddressKind, address: Pick<Address, "userId" | "verifiedAt">, askedAgain = false): "decline" | "stop_emails" {
  if (kind !== "confirmation" || address.userId !== null) return "stop_emails";
  return address.verifiedAt === null || askedAgain ? "decline" : "stop_emails";
}

/** What a confirmed, unclaimed address was asked about again, for a confirmation link (see unsubscribeAction). Null for any other link or address. */
export const askedAgainFor = (env: Env, kind: AddressKind, address: Pick<Address, "email" | "userId" | "verifiedAt">): Promise<StoppedKinds | null> =>
  kind === "confirmation" && address.userId === null && address.verifiedAt !== null ? askedAgain(env, address.email) : Promise.resolve(null);

/**
 * Does what an unsubscribe link asks. Returns null when its address no longer exists. Doing it twice is
 * harmless. `kinds` says whether what it stopped was forms, lists or both, so the page can say which.
 */
export async function unsubscribe(env: Env, kind: AddressKind, addressId: string): Promise<{ email: string; action: "decline" | "stop_emails"; kinds: StoppedKinds } | null> {
  const db = getDb(env);
  const address = await db.select().from(emailAddresses).where(eq(emailAddresses.id, addressId)).get();
  if (!address) return null;
  const asked = await askedAgainFor(env, kind, address);
  const action = unsubscribeAction(kind, address, asked !== null);
  if (action === "decline") {
    const declined = await declineAddress(env, address);
    return { email: address.email, action, kinds: asked ?? stoppedKinds(declined.formIds.length, declined.lists) };
  }
  if (!address.userId && (await addressKinds(env, address.email)) === "lists") {
    await db
      .update(forms)
      .set({ settings: sql`json_set(${forms.settings}, '$.notifyMode', 'off')` })
      .where(and(isNull(forms.userId), eq(forms.ownerEmail, address.email), eq(forms.kind, "list")));
    return { email: address.email, action, kinds: "lists" };
  }

  const owned = address.userId ? eq(forms.userId, address.userId) : and(isNull(forms.userId), eq(forms.ownerEmail, address.email));
  const candidates = await db
    .select({ id: channels.id, configEnc: channels.configEnc })
    .from(channels)
    .innerJoin(forms, eq(forms.id, channels.formId))
    .where(and(owned, eq(channels.type, "email"), eq(channels.enabled, true)))
    .all();
  const stop: string[] = [];
  for (const channel of candidates) {
    if ((await decryptJson<EmailChannelConfig>(env, channel.configEnc)).emailAddressId === address.id) stop.push(channel.id);
  }
  if (stop.length) await db.update(channels).set({ enabled: false }).where(inArray(channels.id, stop));
  return { email: address.email, action, kinds: "forms" };
}

export interface FormEmails {
  formId: string;
  formName: string;
  /** The no-account owner the channel emails. */
  email: string | null;
  /** Moved into an account since the link was sent: its emails are the dashboard's business now. */
  claimed: boolean;
  enabled: boolean;
  locale?: Locale;
}

/**
 * Where a "Stop emails for this form" link stands, after turning its channel off or on when `turnOn` is
 * given. Only a no-account form's email channel changes: the form's other channels, its other forms and
 * every message stay as they are. Returns null when the channel no longer exists. Doing it twice is harmless.
 */
export async function formEmails(env: Env, channelId: string, turnOn?: boolean): Promise<FormEmails | null> {
  const db = getDb(env);
  if (turnOn !== undefined) {
    const unclaimed = db.select({ id: forms.id }).from(forms).where(isNull(forms.userId));
    await db
      .update(channels)
      .set({ enabled: turnOn })
      .where(and(eq(channels.id, channelId), eq(channels.type, "email"), inArray(channels.formId, unclaimed)));
  }
  const row = await db
    .select({ formId: forms.id, formName: forms.name, email: forms.ownerEmail, userId: forms.userId, settings: forms.settings, enabled: channels.enabled })
    .from(channels)
    .innerJoin(forms, eq(forms.id, channels.formId))
    .where(and(eq(channels.id, channelId), eq(channels.type, "email")))
    .get();
  if (!row) return null;
  return { formId: row.formId, formName: row.formName, email: row.email, claimed: row.userId !== null, enabled: row.enabled, locale: row.userId ? undefined : row.settings.locale };
}

export interface ListSummaries {
  listId: string;
  listName: string;
  /** The no-account owner the summary goes to. */
  email: string | null;
  /** Moved into an account since the link was sent: its summary is the dashboard's business now. */
  claimed: boolean;
  enabled: boolean;
  locale?: Locale;
}

/**
 * Where a "Stop these summaries" link stands, after turning the list's daily summary off or on when `turnOn`
 * is given: the list's notifyMode goes "off", or back to the default. Only a list outside an account
 * changes; its sign-ups and the owner's other lists and forms stay as they are. Null when the list no
 * longer exists. Doing it twice is harmless.
 */
export async function listSummaries(env: Env, listId: string, turnOn?: boolean): Promise<ListSummaries | null> {
  const db = getDb(env);
  const unclaimedList = and(eq(forms.id, listId), eq(forms.kind, "list"), isNull(forms.userId));
  if (turnOn === true) await db.update(forms).set({ settings: sql`json_remove(${forms.settings}, '$.notifyMode')` }).where(unclaimedList);
  if (turnOn === false) await db.update(forms).set({ settings: sql`json_set(${forms.settings}, '$.notifyMode', 'off')` }).where(unclaimedList);
  const row = await db
    .select({ id: forms.id, name: forms.name, email: forms.ownerEmail, userId: forms.userId, settings: forms.settings })
    .from(forms)
    .where(and(eq(forms.id, listId), eq(forms.kind, "list")))
    .get();
  if (!row) return null;
  return {
    listId: row.id,
    listName: row.name,
    email: row.email,
    claimed: row.userId !== null,
    enabled: row.settings.notifyMode !== "off",
    locale: row.userId ? undefined : row.settings.locale,
  };
}
