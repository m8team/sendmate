/** Pure rules for the admin console pages: filters in the URL, spike detection, labels. */
import { ACTIVITY_WINDOWS, bigMailProvider, DECLINED_REASON, type ActivityFilters, type ActivityWindow, type AdminFormRef, type AdminNowDto, type FormKind, type MadeVia, type NowMetric } from '@sendm8/shared';
import { ago, countryName } from '../pulse';

export const FILTER_KEYS = ['window', 'status', 'country', 'ip', 'site', 'owner', 'account', 'form', 'kind'] as const;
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
  kind: 'Kind',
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
  if (out.kind && !(out.kind in KIND_LABELS)) delete out.kind;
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

/** What the Live page's feed shows: submissions (the default), new forms and lists, or sign-ups to lists. */
export type LiveView = 'submissions' | 'forms' | 'signups';

/** A link to the live page with these filters. */
export const liveLink = (filters: ActivityFilters, view?: LiveView) => `/app/admin/live${filtersToQuery(filters, { view: view === 'submissions' ? undefined : view })}`;

/** The Live page's view from its query string: anything unknown is submissions. */
export function liveViewFrom(search: string): LiveView {
  const view = new URLSearchParams(search).get('view');
  return view === 'forms' || view === 'signups' ? view : 'submissions';
}

/**
 * Filters a view can't take, which switching to it drops: status means something different in each feed,
 * only new forms and lists have a kind, and sign-ups keep no country.
 */
export function filtersForView(filters: ActivityFilters, view: LiveView): ActivityFilters {
  const { status: _status, kind, country, ...rest } = filters;
  return { ...rest, ...(view === 'forms' && kind ? { kind } : {}), ...(view !== 'signups' && country ? { country } : {}) };
}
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
/**
 * True when blocking `owner` exactly is a different block from blocking its whole `inbox`. Not when they're
 * equal, and not for an untagged Gmail spelling, which the API stores as its inbox anyway.
 */
export const exactAddressBlockable = (owner: string | null | undefined, inbox: string | null | undefined): owner is string =>
  Boolean(owner) && owner !== inbox && (owner!.includes('+') || !/@(gmail|googlemail)\.com\.?$/i.test(owner!));

export const domainOf = (email: string | null | undefined) => (email && email.includes('@') ? email.slice(email.lastIndexOf('@') + 1) : '');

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
  lists: { hour: 10, day: 40 },
  listsNoAccount: { hour: 10, day: 40 },
  submissions: { hour: 50, day: 300 },
  spam: { hour: 30, day: 200 },
  // A launch day on one list can pass this: it's flagged all the same, to be looked at once.
  signUps: { hour: 50, day: 300 },
  confirmations: { hour: 10, day: 40 },
  emails: { hour: 50, day: 300 },
};

export function metricLevels(m: NowMetric) {
  const floor = FLOORS[m.key];
  return { hour: level(m.hour, m.hourNormal, floor.hour), day: level(m.day, m.dayNormal, floor.day) };
}

/**
 * "usually 0.4 an hour" / "usually 12 a day" / "usually none". `per` names what the average is over, so a
 * count for part of a day isn't read against a smaller number than it is.
 */
export function usual(normal: number | null, per = '') {
  if (normal === null) return '';
  if (normal === 0) return per ? `usually none ${per}` : 'usually none';
  const value = normal < 10 ? normal.toLocaleString('en-GB', { maximumFractionDigits: 1 }) : Math.round(normal).toLocaleString('en-GB');
  return per ? `usually ${value} ${per}` : `usually ${value}`;
}

/** "17:00 UTC". The hourly cap and its counter run on UTC clock hours. */
export const utcClock = (ms: number) => `${new Date(ms).toISOString().slice(11, 16)} UTC`;

export type CapLevel = 'normal' | 'warn' | 'paused';

/** Where this hour's count of new no-account forms stands against the cap: warned from half, paused at the cap. */
export function capLevel(cap: AdminNowDto['hourlyCap']): CapLevel {
  if (cap.pausedUntil !== null || cap.opened >= cap.cap) return 'paused';
  return cap.opened >= cap.warnAt ? 'warn' : 'normal';
}

export const WINDOW_LABELS: Record<ActivityWindow, string> = { '1h': '1 hour', '6h': '6 hours', '24h': '24 hours', '7d': '7 days', '30d': '30 days' };

export const SUBMISSION_STATUS_LABELS: Record<string, string> = { ok: 'Delivered', spam: 'Spam', held: 'Held', pending_challenge: 'Challenged' };
/** A form takes submissions at /f/; a list takes sign-ups at /l/ and delivers nothing. Every row says which. */
export const KIND_LABELS: Record<FormKind, string> = { form: 'Form', list: 'List' };
/** "form" or "list", for running text: "Open list", "Disable form". */
export const kindWord = (kind: FormKind | undefined) => (kind === 'list' ? 'list' : 'form');
/** The breadcrumb's last two steps on one form's or list's page. A list's go back to the lists, not to every form. */
export const kindCrumbs = (kind: FormKind | undefined): [{ label: string; href: string }, { label: string }] =>
  kind === 'list' ? [{ label: 'Lists', href: '/app/admin/lists' }, { label: 'List' }] : [{ label: 'Forms', href: '/app/admin/forms' }, { label: 'Form' }];

/** The console tab a form's or list's page belongs under. */
export const kindTab = (kind: FormKind | undefined) => (kind === 'list' ? 'lists' : 'forms');

/**
 * The Forms tab used to hold lists too, behind `?kind=list`: such a link now opens the Lists tab, with the
 * search, status and owner filters it carried. Null for any other address, which stays on Forms.
 */
export function listsRedirect(search: string): string | null {
  const params = new URLSearchParams(search);
  if (params.get('kind') !== 'list') return null;
  params.delete('kind');
  const qs = params.toString();
  return `/app/admin/lists${qs ? `?${qs}` : ''}`;
}

export type Fill = 'ok' | 'near' | 'full';

/** How full a list is against its cap: near from 80%, when its owner is warned, and full at the cap. */
export function fillLevel(people: number, cap: number): Fill {
  if (cap > 0 && people >= cap) return 'full';
  return cap > 0 && people >= cap * 0.8 ? 'near' : 'ok';
}

/** "1,204 of 10,000" for a list's people against its cap. */
export const ofCap = (people: number, cap: number) => `${people.toLocaleString('en-GB')} of ${cap.toLocaleString('en-GB')}`;

/** "1 person" / "12 people". */
export const peopleCount = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'person' : 'people'}`;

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
 * Why a new form or list has no request to show (no first message or sign-up, and no test post's request
 * kept), from what the row says about it. Only a form made in the dashboard is said to be one: an endpoint
 * opened at its address with no account was opened by someone posting to it, whatever came of it since.
 */
export function noRequestNote(madeVia: MadeVia, form: Pick<AdminFormRef, 'kind' | 'userId' | 'status' | 'flaggedReason'>): string {
  const list = form.kind === 'list';
  const things = list ? 'sign-ups' : 'messages';
  if (madeVia === 'dashboard') return `Made in the dashboard. No ${things} ${list ? 'on it' : 'stored'}, so no request to show.`;
  if (form.flaggedReason === DECLINED_REASON) return `Opened at its address with no account. Its owner said “Not me”, which deleted its ${things}, so no request to show.`;
  if (form.userId) return `Opened at its address, then claimed into an account. No ${things} ${list ? 'on it now' : 'stored'}, so no request to show.`;
  if (list) return 'Opened at its address with no account. Its sign-ups were deleted, so no request to show.';
  if (form.status === 'active') return 'Opened at its address with no account and confirmed by its owner. No messages stored, so no request to show.';
  return 'Opened at its address with no account, and no message stored: a test post opened it before those kept their request, or its messages were deleted. No request to show.';
}

/** Big mail providers (the list is shared with the Worker, which refuses them as one-tap domain blocks). */
export const bigProvider = bigMailProvider;

/** One thing the Block sheet can block (blocks.ts has the same shape). */
export type RowBlockTarget = { type: 'ip_hash' | 'email' | 'email_domain' | 'site'; value: string; label?: string };

/**
 * What can be blocked from a row: its request's IP hash and site, and for a no-account form the whole
 * inbox (covers every +tag, and Gmail's dots), the exact address and the domain. The request is a stored
 * message's, or for an endpoint a test post opened, that post's.
 */
export function rowBlockTargets(form: Pick<AdminFormRef, 'owner' | 'inbox' | 'userId'>, meta: { ipHash: string | null; site: string | null } | null): (RowBlockTarget | null)[] {
  const owner = form.owner;
  const noAccount = Boolean(owner) && !form.userId;
  const inbox = noAccount ? form.inbox : null;
  const domain = noAccount ? domainOf(owner) : '';
  return [
    meta?.ipHash ? { type: 'ip_hash', value: meta.ipHash } : null,
    inbox ? { type: 'email', value: inbox, label: 'Whole inbox (every +tag)' } : null,
    noAccount && exactAddressBlockable(owner, inbox) ? { type: 'email', value: owner, label: 'This exact address' } : null,
    domain && !bigProvider(domain) ? { type: 'email_domain', value: domain } : null,
    meta?.site ? { type: 'site', value: meta.site } : null,
  ];
}

/** "just now" under a minute, otherwise "4m ago", "3h ago". */
export const since = (at: number, now = Date.now()) => (now - at < 60_000 ? 'just now' : ago(at, now));
