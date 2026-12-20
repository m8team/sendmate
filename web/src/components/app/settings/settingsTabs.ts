import type { FormKind } from '@sendm8/shared';
import { t } from '../../../i18n';

/** The form settings tab rail: which tabs exist, and how the keyboard moves between them. */
export const tabs = [
  { id: 'general', label: t.settings.tabs.general, icon: 'settings' },
  { id: 'notifications', label: t.settings.tabs.notifications, icon: 'bell' },
  { id: 'channels', label: t.settings.tabs.channels, icon: 'send' },
  { id: 'spam', label: t.settings.tabs.spam, icon: 'shield' },
  { id: 'danger', label: t.settings.tabs.danger, icon: 'alert' },
] as const;

export type TabId = (typeof tabs)[number]['id'];
export type Tab = (typeof tabs)[number];

/** A list has no channels, so no Channels tab. */
export const tabsFor = (kind: FormKind): readonly Tab[] => (kind === 'list' ? tabs.filter((tab) => tab.id !== 'channels') : tabs);

/** Index of the tab a key press moves to (ARIA tabs pattern), or null when the key isn't a tab key. */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (key === 'ArrowDown' || key === 'ArrowRight') return (current + 1) % count;
  if (key === 'ArrowUp' || key === 'ArrowLeft') return (current - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

/** The tab a URL hash like `#spam` points at, if any (and if it's one of `available`). */
export function tabFromHash(hash: string, available: readonly Tab[] = tabs): TabId | null {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  return available.find((tab) => tab.id === h)?.id ?? null;
}
