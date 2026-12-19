/** Pure rules for the admin console pages: filters in the URL, spike detection, labels. */
import { ACTIVITY_WINDOWS, type ActivityFilters, type ActivityWindow, type NowMetric } from '@sendm8/shared';
import { ago, countryName } from '../pulse';

export const FILTER_KEYS = ['window', 'status', 'country', 'ip', 'site', 'owner', 'account', 'form'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

export const FILTER_LABELS: Record<FilterKey, string> = {
  window: 'Window',
  status: 'Status',
  country: 'Country',
  ip: 'IP hash',
  site: 'Site',
  owner: 'Owner',
  account: 'Account',
  form: 'Form',
};

/** Filters from a query string. Unknown keys and empty values are dropped; the API checks the rest. */
export function filtersFromQuery(search: string): ActivityFilters {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key)?.trim();
    if (value) out[key] = value;
  }
  if (out.window && !(ACTIVITY_WINDOWS as readonly string[]).includes(out.window)) delete out.window;
  return out as ActivityFilters;
}

export function filtersToQuery(filters: ActivityFilters, extra: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** A link to the live page with these filters. */
export const liveLink = (filters: ActivityFilters, view?: 'forms' | 'submissions') => `/app/admin/live${filtersToQuery(filters, { view })}`;
export const formLink = (id: string) => `/app/admin/form?id=${encodeURIComponent(id)}`;
export const userLink = (id: string) => `/app/admin/user?id=${encodeURIComponent(id)}`;

/** The first 8 characters of an IP hash: enough to tell them apart by eye, short enough for a phone. */
export const ipShort = (hash: string | null | undefined) => (hash ? hash.slice(0, 8) : '');

/** "GB · United Kingdom"; Cloudflare reports Tor as T1. */
export function countryLabel(code: string | null | undefined) {
  if (!code) return 'Unknown country';
  if (code === 'T1') return 'T1 · Tor';
  return `${code} · ${countryName(code)}`;
}

/** The part of an address after the @. */
export const domainOf = (email: string | null | undefined) => (email && email.includes('@') ? email.slice(email.lastIndexOf('@') + 1) : '');

/**
 * The inbox an address lands in: without a +tag, and for Gmail without dots. Mirrors the Worker's
 * admin/inbox.ts, so a filter by inbox matches what the offender list grouped.
 */
export function inboxOf(email: string) {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf('@');
  if (at <= 0) return lower;
  let local = lower.slice(0, at);
  let domain = lower.slice(at + 1);
  const plus = local.indexOf('+');
  if (plus > 0) local = local.slice(0, plus);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.replaceAll('.', '');
    domain = 'gmail.com';
  }
  return `${local}@${domain}`;
}

export type Level = 'quiet' | 'normal' | 'high' | 'spike';

/**
 * How a count compares with its usual level. A spike is at least three times the usual and big enough
 * to matter (a jump from 0 to 2 isn't an attack); high is at least twice. Small numbers stay normal.
 */
export function level(value: number | null, normal: number | null, floor: number): Level {
  if (value === null) return 'normal';
  if (value === 0) return 'quiet';
  const usual = normal ?? 0;
  if (value >= floor && value >= Math.max(3 * usual, usual + floor)) return 'spike';
  if (value >= floor / 2 && value >= 2 * usual && value > usual + 1) return 'high';
  return 'normal';
}

/** Floors per metric: how many in an hour (or a day) before it can count as a spike. */
const FLOORS: Record<NowMetric['key'], { hour: number; day: number }> = {
  forms: { hour: 10, day: 40 },
  formsNoAccount: { hour: 10, day: 40 },
  submissions: { hour: 50, day: 300 },
  spam: { hour: 30, day: 200 },
  confirmations: { hour: 10, day: 40 },
  emails: { hour: 50, day: 300 },
};

export function metricLevels(m: NowMetric) {
  const floor = FLOORS[m.key];
  return { hour: level(m.hour, m.hourNormal, floor.hour), day: level(m.day, m.dayNormal, floor.day) };
}

/** "usually 0.4" / "usually 12" / "usually none". */
export function usual(normal: number | null) {
  if (normal === null) return '';
  if (normal === 0) return 'usually none';
  return `usually ${normal < 10 ? normal.toLocaleString('en-GB', { maximumFractionDigits: 1 }) : Math.round(normal).toLocaleString('en-GB')}`;
}

export const WINDOW_LABELS: Record<ActivityWindow, string> = { '1h': '1 hour', '6h': '6 hours', '24h': '24 hours', '7d': '7 days', '30d': '30 days' };

export const SUBMISSION_STATUS_LABELS: Record<string, string> = { ok: 'Delivered', spam: 'Spam', held: 'Held', pending_challenge: 'Challenged' };
export const FORM_STATUS_LABELS: Record<string, string> = { active: 'Live', pending_confirmation: 'Unconfirmed', paused: 'Paused', disabled: 'Disabled' };
export const submissionStatusTag: Record<string, string> = { ok: 'tag-ok', spam: 'tag-signal', held: 'tag-warn', pending_challenge: '' };

/** True when filters narrow beyond the window and status, which the bulk action insists on. */
export const narrowed = (f: ActivityFilters) => Boolean(f.owner || f.ip || f.country || f.site || f.form);

/** "Mozilla/5.0 (iPhone; …) Safari" → a short browser/OS hint for a list row. The full string sits beside it. */
export function browserHint(ua: string | null | undefined) {
  if (!ua) return 'No user agent';
  const s = ua.toLowerCase();
  const os = /iphone|ipad/.test(s) ? 'iOS' : /android/.test(s) ? 'Android' : /windows/.test(s) ? 'Windows' : /mac os/.test(s) ? 'macOS' : /linux/.test(s) ? 'Linux' : '';
  const app = /curl|wget|python|go-http|node|axios|okhttp|java\//.test(s)
    ? 'Script'
    : /edg\//.test(s)
      ? 'Edge'
      : /firefox/.test(s)
        ? 'Firefox'
        : /chrome|crios/.test(s)
          ? 'Chrome'
          : /safari/.test(s)
            ? 'Safari'
            : 'Other';
  return os ? `${app} · ${os}` : app;
}

/**
 * Big mail providers. Blocking one of these domains would shut out a large share of honest users,
 * so the console never offers it as a one-tap block (the Blocks page still allows it, typed out).
 */
const BIG_PROVIDERS = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'aol.com', 'gmx.com', 'gmx.de', 'web.de', 'mail.ru', 'yandex.ru', 'qq.com', '163.com']);
export const bigProvider = (domain: string) => BIG_PROVIDERS.has(domain.toLowerCase());

/** "just now" under a minute, otherwise "4m ago", "3h ago". */
export const since = (at: number, now = Date.now()) => (now - at < 60_000 ? 'just now' : ago(at, now));
