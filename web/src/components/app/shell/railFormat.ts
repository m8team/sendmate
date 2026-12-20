/** Pure logic for the dashboard rail: its two pigeonhole groups, unread badges, the "Emails today" meter and the current section. */
import type { EmailSettingsDto, FormKind } from '@sendm8/shared';
import { t } from '../../../i18n';

/** The forms under Forms and the lists under Lists, each in the order the API gave them. */
export function railGroups<T extends { kind?: FormKind }>(all: T[]): { forms: T[]; lists: T[] } {
  return { forms: all.filter((f) => f.kind !== 'list'), lists: all.filter((f) => f.kind === 'list') };
}

/** The red count on a pigeonhole. Hidden at zero. */
export function unreadBadge(count: number, more = false) {
  return {
    hidden: count === 0,
    text: `${count}${more ? '+' : ''}`,
    label: t.shell.rail.unread({ n: count, more }),
  };
}

/** What the rail's email meter reads: your own key is uncapped, otherwise today's use against the allowance. */
export function usageReading(s: Pick<EmailSettingsDto, 'byok' | 'usage'>): { text: string; pct: number; high: boolean | null } {
  if (s.byok.configured && s.byok.healthy) return { text: t.shell.rail.ownKey, pct: 0, high: null };
  const pct = Math.min(100, Math.round((s.usage.instantToday / Math.max(1, s.usage.instantLimit)) * 100));
  return { text: `${s.usage.instantToday}/${s.usage.instantLimit}`, pct, high: pct > 80 };
}

/** Which rail section a dashboard URL belongs to, for marking the current link after navigation. */
export function railSection(pathname: string): 'forms' | 'new' | 'lists' | 'email' | 'admin' | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/app') return 'forms';
  // Only the Lists page itself: on a list's own pages the rail marks the list instead.
  if (path === '/app/lists') return 'lists';
  if (path === '/app/onboarding') return 'new';
  if (path === '/app/account/email') return 'email';
  if (path === '/app/admin' || path.startsWith('/app/admin/')) return 'admin';
  return null;
}
