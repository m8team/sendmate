/** The admin pulse's arithmetic: stat tiles with their change against the previous period. */
import type { AdminPulseDto, PulseTotals } from '@sendm8/shared';

export interface Tile {
  key: string;
  label: string;
  value: string;
  /** A second line under the value, e.g. a breakdown. */
  sub?: string;
  /** Change against the previous period, or null when there's nothing to compare. */
  delta: { text: string; up: boolean; good: boolean } | null;
  trend: number[];
}

const n = (value: number) => value.toLocaleString('en-GB');
const pct = (value: number, digits = 0) => `${(value * 100).toFixed(digits)}%`;
const ratio = (part: number, whole: number) => (whole ? part / whole : 0);

/**
 * A count's change in percent; "new" when it rose from zero. Rates (already percentages) change in
 * points instead, so a spam rate going from 4% to 6% reads "+2 pts", not "+50%".
 */
export function change(current: number, previous: number, opts: { rate?: boolean; upIsGood?: boolean } = {}): Tile['delta'] {
  const upIsGood = opts.upIsGood ?? true;
  if (current === previous) return null;
  const up = current > previous;
  let text: string;
  if (opts.rate) text = `${up ? '+' : '−'}${(Math.abs(current - previous) * 100).toFixed(1)} pts`;
  else if (previous === 0) text = 'new';
  else text = `${up ? '+' : '−'}${Math.round(Math.abs(ratio(current - previous, previous)) * 100)}%`;
  return { text, up, good: up === upIsGood };
}

const spamRate = (t: Pick<PulseTotals, 'spam' | 'delivered'>) => ratio(t.spam, t.spam + t.delivered);
const bounceRate = (t: Pick<PulseTotals, 'bounces' | 'emails'>) => ratio(t.bounces, t.emails);

export function tiles(p: AdminPulseDto): Tile[] {
  const { current: c, previous: v, daily } = p;
  const series = (pick: (d: AdminPulseDto['daily'][number]) => number) => daily.map(pick);
  return [
    { key: 'delivered', label: 'Submissions delivered', value: n(c.delivered), delta: change(c.delivered, v.delivered), trend: series((d) => d.delivered) },
    {
      key: 'forms',
      label: 'New forms',
      value: n(c.forms),
      sub: `${n(c.formsNoAccount)} without an account`,
      delta: change(c.forms, v.forms),
      trend: series((d) => d.forms),
    },
    {
      key: 'lists',
      label: 'New lists',
      value: n(c.lists),
      sub: `${n(c.signUps)} ${c.signUps === 1 ? 'person' : 'people'} signed up`,
      delta: change(c.lists, v.lists),
      trend: series((d) => d.signUps),
    },
    { key: 'accounts', label: 'New accounts', value: n(c.accounts), delta: change(c.accounts, v.accounts), trend: series((d) => d.accounts) },
    {
      key: 'active',
      label: 'Active forms',
      value: n(c.activeForms),
      sub: `${n(c.liveForms)} live on a public site`,
      delta: change(c.activeForms, v.activeForms),
      trend: p.weeklyActive.map((w) => w.forms),
    },
    {
      key: 'spam',
      label: 'Spam caught',
      value: pct(spamRate(c), 1),
      sub: `${n(c.spam)} submissions`,
      delta: change(spamRate(c), spamRate(v), { rate: true, upIsGood: false }),
      trend: series((d) => ratio(d.spam, d.spam + d.delivered)),
    },
    { key: 'emails', label: 'Emails sent', value: n(c.emails), delta: change(c.emails, v.emails), trend: series((d) => d.emails) },
    {
      key: 'bounces',
      label: 'Bounce rate',
      value: pct(bounceRate(c), 1),
      sub: `${n(c.bounces)} bounced · aim under 2%`,
      delta: change(bounceRate(c), bounceRate(v), { rate: true, upIsGood: false }),
      trend: series((d) => ratio(d.bounces, d.emails)),
    },
    {
      key: 'confirm',
      label: 'Forms confirmed',
      value: pct(ratio(p.funnel.confirmed, p.funnel.created)),
      sub: `${n(p.funnel.confirmed)} of ${n(p.funnel.created)} new forms`,
      delta: null,
      trend: [],
    },
  ];
}

/** The funnel as bar rows, each with its share of the forms created. */
export function funnelRows(f: AdminPulseDto['funnel']) {
  const share = (value: number) => (f.created ? `${Math.round((value / f.created) * 100)}%` : '');
  return [
    { label: 'Created', value: f.created, note: '' },
    { label: 'Confirmed', value: f.confirmed, note: share(f.confirmed), title: 'The owner clicked the confirmation link, or the form was made in an account' },
    { label: 'Got a submission', value: f.submitted, note: share(f.submitted) },
    { label: 'Live on a site', value: f.live, note: share(f.live), title: 'A submission from a public website, from someone other than the owner' },
    { label: 'Owner has account', value: f.claimed, note: share(f.claimed) },
  ];
}

/** "8 Dec" for a day key, "w/c 7 Dec" for a week key. */
export function shortDay(key: string) {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
export function longDay(key: string) {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** "4h ago", "3d ago": compact, for the recent lists. */
export function ago(ms: number, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - ms) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** Country name in English for an ISO code; "Unknown" for missing. */
export function countryName(code: string) {
  if (!code || code === '??' || code === 'XX') return 'Unknown';
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Language name in English for a locale tag; "Not detected" for unknown. */
export function languageName(tag: string) {
  if (!tag || tag === 'unknown') return 'Not detected';
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(tag) ?? tag;
  } catch {
    return tag;
  }
}
