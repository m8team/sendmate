/** Pure checks for the account Settings page: Resend keys, sender addresses and recipients. */
import type { EmailAddressDto } from '@sendm8/shared';
import { t } from '../../../i18n';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Why a pasted Resend API key can't be right, or '' if it looks fine. */
export function checkKeyFormat(v: string) {
  if (!v) return t.account.key.formatEmpty;
  if (/\s/.test(v)) return t.account.key.formatSpace;
  if (!v.startsWith('re_')) return t.account.key.formatPrefix;
  if (v.length < 11) return t.account.key.formatShort;
  if (!/^re_[A-Za-z0-9_-]+$/.test(v)) return t.account.key.formatChars;
  return '';
}

/** Checks a from address, either `hello@domain.com` or `Name <hello@domain.com>`. */
export function checkFrom(v: string) {
  if (!v) return t.account.sender.fromEmpty;
  const m = v.match(/^(?:[^<>]{1,100}<([^<>]+)>|([^<>\s]+))$/);
  const address = (m?.[1] ?? m?.[2])?.trim() ?? '';
  if (!EMAIL_RE.test(address)) return t.account.sender.fromBad;
  return '';
}

/** Checks the part before the @ in the verified-domain picker. */
export function checkLocalPart(v: string) {
  return /^[a-z0-9][a-z0-9._+-]{0,63}$/i.test(v.trim()) ? '' : t.account.sender.localBad;
}

/** Checks a recipient address typed into "Add an address". */
export function checkNewAddress(v: string) {
  if (!v) return t.account.addresses.newEmpty;
  if (!EMAIL_RE.test(v)) return t.account.addresses.newBad;
  return '';
}

/** The address someone signed in with can't be removed. */
export const isAccountAddress = (a: Pick<EmailAddressDto, 'email'>, accountEmail: string | undefined) => a.email.toLowerCase() === accountEmail?.toLowerCase();

/** The steps shown while Resend checks a key. */
export const keyChecks = [
  { n: 1, text: t.account.key.checkFormat },
  { n: 2, text: t.account.key.checkWho },
  { n: 3, text: t.account.key.checkDomain },
];
