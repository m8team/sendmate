/**
 * Pure helpers for the submission inbox. No DOM, no Intl month names
 * (ICU differs between Node and browsers, which would break hydration): they come from the catalogue.
 */
import type { ChannelType, Submission } from '../../lib/api/types';
import { limits } from '../../config/site';
import { t } from '../../i18n';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
/** Score at or above which a submission is treated as spam (mirrors worker/src/pipeline/spam.ts). */
export const SPAM_LINE = 0.8;
/** Score at which browser posts get the Turnstile challenge, when it's on. */
export const SUSPICIOUS_LINE = 0.35;

const pad = (n: number) => String(n).padStart(2, '0');

export const hhmm = (at: number | string) => {
  const d = new Date(at);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
export const hhmmss = (at: number | string) => {
  const d = new Date(at);
  return `${hhmm(at)}:${pad(d.getUTCSeconds())}`;
};
export const dayMonth = (at: number | string) => {
  const d = new Date(at);
  return t.inbox.time.dayMonth({ day: d.getUTCDate(), month: t.inbox.time.months[d.getUTCMonth()] });
};
/** "14 Sep, 15:35:02 UTC": the full time a submission arrived. */
export const fullTime = (at: number | string) => t.inbox.time.at({ date: dayMonth(at), time: hhmmss(at) });
export const isoDate = (at: number) => new Date(at).toISOString();

export function inMinutes(ms: number) {
  if (ms < HOUR) return t.inbox.time.inMinutes({ n: Math.max(1, Math.round(ms / MIN)) });
  return t.inbox.time.inHours({ n: Math.round(ms / HOUR) });
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function replyTo(s: Submission) {
  const e = (s.special._replyto || s.data._replyto || s.data.email || '').trim();
  return EMAIL_RE.test(e) ? e : null;
}

export function sender(s: Submission) {
  if (s.status === 'held') return t.inbox.sender.held;
  const name = s.data.name?.trim();
  if (name) return name;
  const email = s.data.email?.trim();
  if (email) return email;
  const first = Object.values(s.data).find((v) => v.trim());
  return first?.trim() || t.inbox.sender.anonymous;
}

export function preview(s: Submission) {
  if (s.status === 'held') return t.inbox.previewHeld({ fields: Object.keys(s.data).join(', ') });
  if (s.data.message?.trim()) return s.data.message.trim();
  const who = sender(s);
  return Object.entries(s.data)
    .filter(([k, v]) => v.trim() && k !== 'name' && k !== 'email' && !k.startsWith('_') && v.trim() !== who)
    .map(([, v]) => v.trim().replace(/\s+/g, ' '))
    .join(' · ');
}

export function verdict(s: Submission) {
  const v = t.inbox.verdict;
  if (s.status === 'held') return { word: v.held, tone: 'warn' as const };
  if (s.status === 'pending_challenge') return { word: v.captcha, tone: 'warn' as const };
  if (s.status === 'spam') return s.spamScore >= SPAM_LINE ? { word: v.spam, tone: 'bad' as const } : { word: v.markedByYou, tone: 'bad' as const };
  if (s.spamScore >= SPAM_LINE) return { word: v.letThrough, tone: 'warn' as const };
  if (s.spamScore >= SUSPICIOUS_LINE) return { word: v.suspicious, tone: 'warn' as const };
  if (s.spamScore >= 0.15) return { word: v.probablyFine, tone: 'ok' as const };
  return { word: v.human, tone: 'ok' as const };
}

/** When the daily digest containing this submission goes (or went) out. */
export function digestTime(createdAt: number | string, digestHourUtc: number = limits.digestHourUtc) {
  const d = new Date(createdAt);
  let at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), digestHourUtc);
  if (d.getTime() >= at) at += DAY;
  return at;
}

export function channelIcon(type: ChannelType | null) {
  if (!type) return 'send' as const;
  return ({ email: 'mail', discord: 'discord', slack: 'slack', telegram: 'telegram', webhook: 'webhook' } as const)[type];
}
export function channelName(type: ChannelType | null) {
  const c = t.inbox.channels;
  if (!type) return c.channel;
  return { email: c.email, discord: 'Discord', slack: 'Slack', telegram: 'Telegram', webhook: c.webhook }[type];
}

/** A submission as the API shape (plus tracking number), for "Copy JSON". */
export function toJson(s: Submission) {
  const { id, tracking, createdAt, status, spamScore, spamReasons, starred, raw, special, files, meta, deliveries } = s;
  return JSON.stringify(
    {
      id,
      tracking,
      createdAt: isoDate(createdAt),
      status,
      spamScore,
      spamReasons,
      starred,
      data: raw,
      special,
      files: files.map(({ field, name, size, type }) => ({ field, name, size, type })),
      country: meta.country,
      referrer: meta.referrer,
      userAgent: meta.userAgent,
      deliveries: deliveries.map((d) => ({ channel: d.label, status: d.status, attempts: d.attempts, at: isoDate(d.at), ...(d.error && { error: d.error }) })),
    },
    null,
    2,
  );
}

export function ago(at: number | string, now: number) {
  const d = now - new Date(at).getTime();
  const w = t.inbox.time;
  if (d < MIN) return w.justNow;
  if (d < HOUR) return w.minutesAgo({ n: Math.round(d / MIN) });
  if (d < DAY) return w.hoursAgo({ n: Math.round(d / HOUR) });
  if (d < 2 * DAY) return w.yesterday;
  if (d < 30 * DAY) return w.daysAgo({ n: Math.round(d / DAY) });
  return dayMonth(at);
}
