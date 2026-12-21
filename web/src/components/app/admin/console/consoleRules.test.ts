import { describe, expect, it } from 'vitest';
import {
  bigProvider,
  browserHint,
  capLevel,
  countryLabel,
  exactAddressBlockable,
  fillLevel,
  filtersForView,
  filtersFromQuery,
  filtersToQuery,
  ipShort,
  kindCrumbs,
  kindTab,
  level,
  listsRedirect,
  liveLink,
  liveViewFrom,
  metricLevels,
  narrowed,
  noRequestNote,
  ofCap,
  peopleCount,
  rowBlockTargets,
  usual,
  utcClock,
} from './consoleRules';

describe('filters in the URL', () => {
  it('round-trip, dropping empty and unknown values', () => {
    const filters = filtersFromQuery('?window=1h&owner=kim%2Bx%40gmail.com&country=T1&junk=1&site=');
    expect(filters).toEqual({ window: '1h', owner: 'kim+x@gmail.com', country: 'T1' });
    expect(filtersToQuery(filters)).toBe('?window=1h&country=T1&owner=kim%2Bx%40gmail.com');
    expect(filtersFromQuery('?window=2d')).toEqual({});
    expect(liveLink({ ip: 'abcd1234' }, 'forms')).toBe('/app/admin/live?ip=abcd1234&view=forms');
  });

  it('keep a kind of form or list, and drop any other kind', () => {
    expect(filtersFromQuery('?kind=list&window=24h')).toEqual({ kind: 'list', window: '24h' });
    expect(filtersToQuery({ kind: 'list' }, { view: 'forms' })).toBe('?kind=list&view=forms');
    expect(filtersFromQuery('?kind=newsletter')).toEqual({});
    // A kind alone doesn't narrow a bulk action: every list in the window would match.
    expect(narrowed({ window: '1h', kind: 'list' })).toBe(false);
  });

  it('knows when a bulk action is narrow enough', () => {
    expect(narrowed({ window: '1h', status: 'active' })).toBe(false);
    expect(narrowed({ window: '1h', country: 'T1' })).toBe(true);
  });
});

describe('labels', () => {
  it('shortens IP hashes and names countries, Tor included', () => {
    expect(ipShort('0123456789abcdef0123456789abcdef')).toBe('01234567');
    expect(ipShort(null)).toBe('');
    expect(countryLabel('T1')).toBe('T1 · Tor');
    expect(countryLabel('GB')).toBe('GB · United Kingdom');
    expect(countryLabel(null)).toBe('Unknown country');
  });

  it('names the browser and scripts', () => {
    expect(browserHint('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1')).toBe('Safari · iOS');
    expect(browserHint('curl/8.4.0')).toBe('Script');
    expect(browserHint(null)).toBe('No user agent');
  });
});

describe('spikes', () => {
  it('flags a big jump over the usual level, not small numbers', () => {
    expect(level(300, 0.4, 10)).toBe('spike');
    expect(level(2, 0, 10)).toBe('normal');
    expect(level(0, 3, 10)).toBe('quiet');
    expect(level(12, 5, 10)).toBe('high');
    expect(level(30, 25, 10)).toBe('normal');
    expect(level(null, null, 10)).toBe('normal');
  });

  it('applies per-metric floors', () => {
    expect(metricLevels({ key: 'forms', label: '', hour: 941, day: 960, hourNormal: 0.5, dayNormal: 12 })).toEqual({ hour: 'spike', day: 'spike' });
    expect(metricLevels({ key: 'submissions', label: '', hour: 20, day: 300, hourNormal: 10, dayNormal: 250 })).toEqual({ hour: 'normal', day: 'normal' });
  });

  it('says what usual is', () => {
    expect(usual(0)).toBe('usually none');
    expect(usual(0.42)).toBe('usually 0.4');
    expect(usual(1234.5)).toBe('usually 1,235');
    expect(usual(null)).toBe('');
    expect(usual(0.42, 'an hour')).toBe('usually 0.4 an hour');
    expect(usual(0, 'in a whole day')).toBe('usually none in a whole day');
  });

  it('reads the hourly cap: warned from half, paused at the cap', () => {
    const hourStart = Date.UTC(2026, 11, 18, 16);
    const cap = (opened: number) => ({ opened, cap: 100, warnAt: 50, hourStart, pausedUntil: opened >= 100 ? hourStart + 3_600_000 : null });
    expect(capLevel(cap(37))).toBe('normal');
    expect(capLevel(cap(50))).toBe('warn');
    expect(capLevel(cap(100))).toBe('paused');
    expect(utcClock(hourStart + 3_600_000)).toBe('17:00 UTC');
  });
});

describe('one-tap domain blocks', () => {
  it('are never offered for the big mail providers', () => {
    expect(bigProvider('Gmail.com')).toBe(true);
    expect(bigProvider('bakery-lane.co.uk')).toBe(false);
  });
});

describe('exactAddressBlockable', () => {
  it('offers the exact address only when blocking it differs from blocking the inbox', () => {
    expect(exactAddressBlockable('kim+shop@example.com', 'kim@example.com')).toBe(true);
    expect(exactAddressBlockable('kim.lee+x@gmail.com', 'kimlee@gmail.com')).toBe(true);
    expect(exactAddressBlockable('kim.lee@gmail.com', 'kimlee@gmail.com')).toBe(false);
    expect(exactAddressBlockable('Kim.Lee@googlemail.com', 'kimlee@gmail.com')).toBe(false);
    expect(exactAddressBlockable('kim@example.com', 'kim@example.com')).toBe(false);
    expect(exactAddressBlockable(null, null)).toBe(false);
  });
});

describe('kindCrumbs', () => {
  it("leads a list's page back to the lists, and a form's back to every form", () => {
    expect(kindCrumbs('list')).toEqual([{ label: 'Lists', href: '/app/admin/lists' }, { label: 'List' }]);
    expect(kindCrumbs('form')).toEqual([{ label: 'Forms', href: '/app/admin/forms' }, { label: 'Form' }]);
    expect(kindCrumbs(undefined)).toEqual(kindCrumbs('form'));
  });
});

describe('lists apart from forms', () => {
  it('puts a list under the Lists tab', () => {
    expect(kindTab('list')).toBe('lists');
    expect(kindTab('form')).toBe('forms');
    expect(kindTab(undefined)).toBe('forms');
  });

  it('sends an old Forms link for lists to the Lists tab, keeping its other filters', () => {
    expect(listsRedirect('?kind=list')).toBe('/app/admin/lists');
    expect(listsRedirect('?q=shop.example.com&kind=list&status=active')).toBe('/app/admin/lists?q=shop.example.com&status=active');
    expect(listsRedirect('?kind=form')).toBeNull();
    expect(listsRedirect('')).toBeNull();
  });

  it('says how full a list is', () => {
    expect(fillLevel(0, 100)).toBe('ok');
    expect(fillLevel(79, 100)).toBe('ok');
    expect(fillLevel(80, 100)).toBe('near');
    expect(fillLevel(100, 100)).toBe('full');
    expect(fillLevel(5, 0)).toBe('ok');
    expect(ofCap(1204, 10000)).toBe('1,204 of 10,000');
    expect(peopleCount(1)).toBe('1 person');
    expect(peopleCount(1200)).toBe('1,200 people');
  });

  it('reads the Live view and drops the filters it cannot take', () => {
    expect(liveViewFrom('?view=signups')).toBe('signups');
    expect(liveViewFrom('?view=forms')).toBe('forms');
    expect(liveViewFrom('?view=nope')).toBe('submissions');
    expect(liveLink({ form: 'abcdefghjk', window: '30d' }, 'signups')).toBe('/app/admin/live?window=30d&form=abcdefghjk&view=signups');
    expect(liveLink({ ip: 'abcd1234' }, 'submissions')).toBe('/app/admin/live?ip=abcd1234');
    const all = { window: '7d' as const, status: 'active', kind: 'list' as const, country: 'GB', site: 'example.com' };
    expect(filtersForView(all, 'signups')).toEqual({ window: '7d', site: 'example.com' });
    expect(filtersForView(all, 'forms')).toEqual({ window: '7d', site: 'example.com', kind: 'list', country: 'GB' });
    expect(filtersForView(all, 'submissions')).toEqual({ window: '7d', site: 'example.com', country: 'GB' });
  });

  it('has spike floors for new lists', () => {
    const quiet = { key: 'lists' as const, label: 'New lists', hour: 1, day: 3, hourNormal: 0.5, dayNormal: 3 };
    expect(metricLevels(quiet)).toEqual({ hour: 'normal', day: 'normal' });
    expect(metricLevels({ ...quiet, key: 'listsNoAccount', hour: 40, hourNormal: 1 }).hour).toBe('spike');
  });
});

describe('what a row can block', () => {
  const noAccount = { owner: 'sales+x-attachment-1-y@burst-target.dev', inbox: 'sales@burst-target.dev', userId: null };

  it('offers the IP hash of the test post that opened an endpoint, as of a first message', () => {
    const opener = { ipHash: 'a'.repeat(32), site: null };
    expect(rowBlockTargets(noAccount, opener).filter(Boolean)).toEqual([
      { type: 'ip_hash', value: 'a'.repeat(32) },
      { type: 'email', value: 'sales@burst-target.dev', label: 'Whole inbox (every +tag)' },
      { type: 'email', value: 'sales+x-attachment-1-y@burst-target.dev', label: 'This exact address' },
      { type: 'email_domain', value: 'burst-target.dev' },
    ]);
    // With no request kept, only the owner's address and domain.
    expect(rowBlockTargets(noAccount, null).filter(Boolean).map((t) => t!.type)).toEqual(['email', 'email', 'email_domain']);
  });

  it("never offers a big mail provider's domain, nor an account's address", () => {
    const gmail = rowBlockTargets({ owner: 'kim+1@gmail.com', inbox: 'kim@gmail.com', userId: null }, { ipHash: null, site: 'shop.dev' }).filter(Boolean);
    expect(gmail.map((t) => t!.type)).toEqual(['email', 'email', 'site']);
    expect(rowBlockTargets({ owner: 'me@agency.dev', inbox: 'me@agency.dev', userId: 'u1' }, { ipHash: 'b'.repeat(32), site: null }).filter(Boolean)).toEqual([{ type: 'ip_hash', value: 'b'.repeat(32) }]);
  });
});

describe('a new form or list with no request to show', () => {
  const form = (over: Partial<{ kind: 'form' | 'list'; userId: string | null; status: 'active' | 'pending_confirmation' | 'disabled' | 'paused'; flaggedReason: string | null }> = {}) => ({
    kind: 'form' as const,
    userId: null,
    status: 'pending_confirmation' as const,
    flaggedReason: null,
    ...over,
  });

  it('is called made in the dashboard only when it was', () => {
    expect(noRequestNote('dashboard', form({ userId: 'u1', status: 'active' }))).toBe('Made in the dashboard. No messages stored, so no request to show.');
    expect(noRequestNote('dashboard', form({ kind: 'list', userId: 'u1', status: 'active' }))).toBe('Made in the dashboard. No sign-ups on it, so no request to show.');
    // Dec 2026: an unconfirmed endpoint a test post opened was labelled as made in the dashboard.
    for (const kind of ['form', 'list'] as const) {
      for (const f of [form({ kind }), form({ kind, userId: 'u1' }), form({ kind, status: 'disabled', flaggedReason: 'declined_by_recipient' }), form({ kind, status: 'active' })]) {
        expect(noRequestNote('address', f)).not.toMatch(/dashboard/);
      }
    }
  });

  it('says what happened to an endpoint opened at its address', () => {
    expect(noRequestNote('address', form())).toBe(
      'Opened at its address with no account, and no message stored: a test post opened it before those kept their request, or its messages were deleted. No request to show.',
    );
    expect(noRequestNote('address', form({ status: 'disabled', flaggedReason: 'declined_by_recipient' }))).toBe(
      'Opened at its address with no account. Its owner said “Not me”, which deleted its messages, so no request to show.',
    );
    expect(noRequestNote('address', form({ kind: 'list', status: 'disabled', flaggedReason: 'declined_by_recipient' }))).toContain('which deleted its sign-ups');
    expect(noRequestNote('address', form({ userId: 'u1', status: 'active' }))).toBe('Opened at its address, then claimed into an account. No messages stored, so no request to show.');
    expect(noRequestNote('address', form({ kind: 'list', userId: 'u1' }))).toBe('Opened at its address, then claimed into an account. No sign-ups on it now, so no request to show.');
    expect(noRequestNote('address', form({ status: 'active' }))).toContain('confirmed by its owner');
    expect(noRequestNote('address', form({ kind: 'list' }))).toBe('Opened at its address with no account. Its sign-ups were deleted, so no request to show.');
  });
});
