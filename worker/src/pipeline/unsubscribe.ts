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
