import type { Locale } from "@sendm8/shared/i18n";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "../db/client";
import { channels, emailAddresses, forms } from "../db/schema";
import type { UnsubscribeKind } from "../lib/unsubscribe-link";
import { decryptJson } from "../lib/secrets";
import type { EmailChannelConfig } from "./deliver";
import { declineAddress } from "./zero-signup";

type Address = typeof emailAddresses.$inferSelect;

/**
 * What an unsubscribe link does for this address:
 *
 * - `decline`: "Not me", for a confirmation link while nobody has confirmed or claimed the address. Its
 *   forms stop for good and what waited for it is deleted, as on the confirm page.
 * - `stop_emails`: turns off every email channel that sends to the address, on the forms it gets email for.
 *   Submissions are still stored, chat and webhook channels carry on, and the owner can turn the channels
 *   back on in the dashboard. For a notification or digest link; and for a confirmation link once the
 *   address is confirmed, since confirmation emails have stopped by then and these are what followed them.
 */
export function unsubscribeAction(kind: UnsubscribeKind, address: Pick<Address, "userId" | "verifiedAt">): "decline" | "stop_emails" {
  return kind === "confirmation" && address.userId === null && address.verifiedAt === null ? "decline" : "stop_emails";
}

/** Does what an unsubscribe link asks. Returns null when its address no longer exists. Doing it twice is harmless. */
export async function unsubscribe(env: Env, kind: UnsubscribeKind, addressId: string): Promise<{ email: string; action: "decline" | "stop_emails" } | null> {
  const db = getDb(env);
  const address = await db.select().from(emailAddresses).where(eq(emailAddresses.id, addressId)).get();
  if (!address) return null;
  const action = unsubscribeAction(kind, address);
  if (action === "decline") {
    await declineAddress(env, address);
    return { email: address.email, action };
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
  return { email: address.email, action };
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
