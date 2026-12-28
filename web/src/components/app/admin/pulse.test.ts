import { describe, expect, it } from 'vitest';
import type { AdminListPulseDto, AdminPulseDto, PulseTotals } from '@sendm8/shared';
import { change, funnelRows, listFunnelRows, listTiles, tiles } from './pulse';

describe('change', () => {
  it('shows counts in percent and rates in points, coloured by whether up is good', () => {
    expect(change(150, 100)).toEqual({ text: '+50%', up: true, good: true });
    expect(change(50, 100)).toEqual({ text: '−50%', up: false, good: false });
    expect(change(3, 0)).toEqual({ text: 'new', up: true, good: true });
    expect(change(0.06, 0.04, { rate: true, upIsGood: false })).toEqual({ text: '+2.0 pts', up: true, good: false });
    expect(change(5, 5)).toBeNull();
  });
});

describe('tiles', () => {
  const totals = (over: Partial<PulseTotals> = {}): PulseTotals => ({
    delivered: 0, spam: 0, forms: 0, formsNoAccount: 0, lists: 0, signUps: 0, accounts: 0, activeForms: 0, liveForms: 0, emails: 0, bounces: 0, ...over,
  });
  const pulse: AdminPulseDto = {
    days: 7,
    allTime: { accounts: 10, forms: 20, submissions: 300, lists: 2, people: 40 },
    current: totals({ delivered: 90, spam: 10, forms: 8, formsNoAccount: 6, lists: 2, signUps: 1, emails: 100, bounces: 3 }),
    previous: totals({ delivered: 60, spam: 15, forms: 4, emails: 80, bounces: 1 }),
    daily: [],
    weeklyActive: [],
    funnel: { created: 8, confirmed: 6, submitted: 5, live: 2, claimed: 1 },
    countries: [],
    accountCountries: [],
    languages: [],
    recentAccounts: [],
    recentForms: [],
  };

  it('works out rates and their change from the totals', () => {
    const byKey = Object.fromEntries(tiles(pulse).map((t) => [t.key, t]));
    expect(byKey.delivered).toMatchObject({ value: '90', delta: { text: '+50%', good: true } });
    expect(byKey.forms).toMatchObject({ value: '8', sub: '6 without an account' });
    // Lists apart from forms, with the people who signed up to any list.
    expect(byKey.lists).toMatchObject({ value: '2', sub: '1 person signed up', delta: { text: 'new' } });
    // Spam 10 of 100 now, 15 of 75 before: the rate fell, which is good.
    expect(byKey.spam).toMatchObject({ value: '10.0%', delta: { up: false, good: true } });
    // Bounces 3 of 100 now against 1 of 80: up, which is bad.
    expect(byKey.bounces).toMatchObject({ value: '3.0%', delta: { up: true, good: false } });
    expect(byKey.confirm).toMatchObject({ value: '75%', sub: '6 of 8 new forms' });
  });

  it('gives each funnel step its share of the forms created', () => {
    expect(funnelRows(pulse.funnel).map((r) => r.note)).toEqual(['', '75%', '63%', '25%', '13%']);
  });
});

describe('list pulse', () => {
  const lists: AdminListPulseDto = {
    days: 7,
    allTime: { lists: 9, people: 1500, noAccountLists: 4, noAccountPeople: 300, nearCap: 2, full: 1 },
    current: { lists: 4, listsNoAccount: 3, signUps: 120, activeLists: 5 },
    previous: { lists: 2, listsNoAccount: 2, signUps: 0, activeLists: 1 },
    daily: [
      { day: '2026-12-19', lists: 1, listsNoAccount: 1, signUps: 20 },
      { day: '2026-12-20', lists: 3, listsNoAccount: 2, signUps: 100 },
    ],
    funnel: { created: 4, confirmed: 3, signedUp: 2, sized: 1, claimed: 1 },
    funnelSize: 10,
    growing: [],
    biggest: [],
    nearCap: [],
    sites: [],
    languages: [],
    recent: [],
  };

  it('has tiles of its own, set against the period before', () => {
    const byKey = Object.fromEntries(listTiles(lists).map((t) => [t.key, t]));
    expect(byKey.lists).toMatchObject({ value: '4', sub: '3 without an account', delta: { text: '+100%', good: true }, trend: [1, 3] });
    expect(byKey.signUps).toMatchObject({ value: '120', sub: 'to 5 lists', delta: { text: 'new' }, trend: [20, 100] });
    expect(byKey.active).toMatchObject({ value: '5', delta: { text: '+400%' } });
    expect(byKey.confirmed).toMatchObject({ value: '75%', sub: '3 of 4 new lists' });
    expect(byKey.people).toMatchObject({ value: '1,500', sub: '300 on 4 no-account lists' });
    expect(byKey.nearCap).toMatchObject({ value: '2', sub: '1 full · 80% or more of what they can hold' });
  });

  it('builds the list funnel with shares of the lists created', () => {
    expect(listFunnelRows(lists.funnel, 10).map((r) => [r.label, r.value, r.note])).toEqual([
      ['Created', 4, ''],
      ['Confirmed', 3, '75%'],
      ['Got a sign-up', 2, '50%'],
      ['10+ people', 1, '25%'],
      ['Owner has account', 1, '25%'],
    ]);
  });
});
