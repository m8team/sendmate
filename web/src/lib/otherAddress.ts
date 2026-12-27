import type { EmailAddressDto } from '@sendm8/shared';
import { t } from '../i18n';

/** What happened when someone added the address their form sends to (see OtherAddressCard.vue). */
export type AddAddressResult =
  | { kind: 'invalid'; message: string }
  /** The address they signed in with: reloading the dashboard claims its forms. */
  | { kind: 'claimed' }
  /** A link went to the address, to choose whether its forms move in. */
  | { kind: 'sent'; email: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function addFormAddress(input: string, add: (email: string, moveForms: true) => Promise<EmailAddressDto>): Promise<AddAddressResult> {
  const email = input.trim();
  if (!EMAIL.test(email)) return { kind: 'invalid', message: t.rack.otherAddress.invalid };
  const added = await add(email, true);
  // A verified address with a link on its way is one whose forms are still elsewhere.
  return added.verified && !added.verificationSentAt ? { kind: 'claimed' } : { kind: 'sent', email: added.email };
}
