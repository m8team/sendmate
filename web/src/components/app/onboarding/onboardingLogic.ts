/**
 * Pure helpers for the onboarding flow: validation copy, the dispatch label's destination list,
 * the API payload for each channel and the snippet tabs' keyboard handling.
 */
import type { EmailAddressDto } from '@sendm8/shared';
import type { CreateChannelInput } from '../../../lib/api/endpoints';
import { channelMeta, isEmail, maskTarget, type AddableChannel, type ChannelDraft } from '../SettingsChannelRules';
import { t } from '../../../i18n';

export type Step = 1 | 2 | 3;
export type StepState = 'current' | 'done' | 'todo';

export const STEPS: Step[] = [1, 2, 3];
export const NAME_MAX = 100;
export const channelOrder: AddableChannel[] = ['discord', 'slack', 'telegram', 'webhook'];

/** Where a step stands, given the step on screen and the furthest one reached. */
export const stepState = (n: Step, step: Step, reached: Step): StepState => (step === n ? 'current' : n < reached ? 'done' : 'todo');

/** Error copy for the form name, or '' when it's fine. */
export function validateName(raw: string): string {
  const v = raw.trim();
  if (!v) return t.onboarding.name.required;
  if (v.length > NAME_MAX) return t.onboarding.name.tooLong({ max: NAME_MAX });
  return '';
}

/** Error copy for a new notification address, or '' when it's fine. */
export function validateNewEmail(raw: string, verified: EmailAddressDto[]): string {
  const v = raw.trim();
  if (!v) return t.onboarding.email.required;
  if (!isEmail(v)) return t.onboarding.email.invalid;
  if (verified.some((e) => e.email === v.toLowerCase())) return t.onboarding.email.alreadyVerified;
  return '';
}

/** The create-channel payload for a draft. */
export function channelInput(c: AddableChannel, d: ChannelDraft): CreateChannelInput {
  if (c === 'telegram') return { type: 'telegram', botToken: d.botToken.trim(), chatId: d.chatId.trim() };
  if (c === 'webhook') return { type: 'webhook', url: d.url.trim() };
  return { type: c, webhookUrl: d.url.trim() };
}

/** Maps an API field name onto the draft field that shows the error. */
export const draftField = (field: string | null, c: AddableChannel): keyof ChannelDraft => {
  if (field === 'botToken' || field === 'chatId') return field;
  if (c === 'telegram') return 'botToken';
  return 'url';
};

export interface Dest {
  key: string;
  icon: 'inbox' | 'mail' | 'discord' | 'slack' | 'telegram' | 'webhook';
  label: string;
  detail: string;
  note?: string;
}

export interface DestinationsInput {
  emailOn: boolean;
  /** The address email goes to, or '' when there isn't one yet. */
  emailTarget: string;
  emailNeedsVerify: boolean;
  chOn: Record<AddableChannel, boolean>;
  chDraft: Record<AddableChannel, ChannelDraft>;
}

/** Everywhere a submission will go, in the order the dispatch label lists them. */
export function destinationsFor({ emailOn, emailTarget, emailNeedsVerify, chOn, chDraft }: DestinationsInput): Dest[] {
  const list: Dest[] = [{ key: 'inbox', icon: 'inbox', label: t.onboarding.dest.inbox, detail: t.onboarding.dest.alwaysOn }];
  if (emailOn) {
    list.push({
      key: 'email',
      icon: 'mail',
      label: t.onboarding.dest.email,
      detail: emailTarget || t.onboarding.dest.addressToCome,
      note: emailNeedsVerify && emailTarget ? t.onboarding.dest.awaitingVerification : undefined,
    });
  }
  for (const c of channelOrder) {
    if (!chOn[c]) continue;
    const d = chDraft[c];
    const filled = c === 'telegram' ? d.botToken.trim() && d.chatId.trim() : d.url.trim();
    list.push({ key: c, icon: channelMeta[c].icon, label: channelMeta[c].name, detail: filled ? maskTarget(c, d) : t.onboarding.dest.detailsToCome });
  }
  return list;
}

/** The status line after a test submission: "Posted SM8 …. Sending it to your inbox, Discord." */
export function testSentNote(tracking: string, destinations: Dest[], emailNeedsVerify: boolean): string {
  const parts = destinations.map((d) =>
    d.key === 'email' && emailNeedsVerify ? t.onboarding.snippet.emailHeld : d.key === 'inbox' ? t.onboarding.snippet.yourInbox : d.label,
  );
  return t.onboarding.snippet.testSent({ tracking, list: parts.join(t.onboarding.snippet.listSeparator) });
}

/** Splits a snippet around the endpoint URL so it can be highlighted. */
export function splitAtEndpoint(code: string, endpoint: string) {
  const i = code.indexOf(endpoint);
  if (i < 0) return { before: code, url: '', after: '' };
  return { before: code.slice(0, i), url: endpoint, after: code.slice(i + endpoint.length) };
}

/** Arrow keys, Home and End for a row of tabs. Null for any other key. */
export function nextTabIndex(key: string, i: number, n: number): number | null {
  if (key === 'ArrowRight') return (i + 1) % n;
  if (key === 'ArrowLeft') return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}
