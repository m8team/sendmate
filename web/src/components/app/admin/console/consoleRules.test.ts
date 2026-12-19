import { describe, expect, it } from 'vitest';
import { bigProvider, browserHint, countryLabel, filtersFromQuery, filtersToQuery, inboxOf, ipShort, level, liveLink, metricLevels, narrowed, usual } from './consoleRules';

describe('filters in the URL', () => {
  it('round-trip, dropping empty and unknown values', () => {
    const filters = filtersFromQuery('?window=1h&owner=kim%2Bx%40gmail.com&country=T1&junk=1&site=');
    expect(filters).toEqual({ window: '1h', owner: 'kim+x@gmail.com', country: 'T1' });
    expect(filtersToQuery(filters)).toBe('?window=1h&country=T1&owner=kim%2Bx%40gmail.com');
    expect(filtersFromQuery('?window=2d')).toEqual({});
    expect(liveLink({ ip: 'abcd1234' }, 'forms')).toBe('/app/admin/live?ip=abcd1234&view=forms');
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

  it('groups addresses by inbox like the Worker does', () => {
    expect(inboxOf('K.i.m+7@GoogleMail.com')).toBe('kim@gmail.com');
    expect(inboxOf('kim+7@example.com')).toBe('kim@example.com');
    expect(inboxOf('k.im@example.com')).toBe('k.im@example.com');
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
  });
});

describe('one-tap domain blocks', () => {
  it('are never offered for the big mail providers', () => {
    expect(bigProvider('Gmail.com')).toBe(true);
    expect(bigProvider('bakery-lane.co.uk')).toBe(false);
  });
});
