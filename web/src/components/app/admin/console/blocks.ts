import { ref } from 'vue';
import type { BlocklistEntryDto, BlocklistType } from '@sendm8/shared';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { toast } from '../../../../lib/toast';

/**
 * The blocklist as the console pages see it, so a row can say "blocked" next to an IP hash, address or
 * site that already is. Loaded once per visit (at most 500 entries) and kept in step with what's
 * blocked or lifted from any page.
 */
export const entries = ref<BlocklistEntryDto[]>([]);
export const loaded = ref(false);
let pending: Promise<void> | null = null;

export function loadBlocks(force = false) {
  if (loaded.value && !force) return Promise.resolve();
  pending ??= api
    .blocklist()
    .then((rows) => {
      entries.value = rows;
      loaded.value = true;
    })
    .catch(() => {
      /* the pages still work without the "blocked" marks */
    })
    .finally(() => (pending = null));
  return pending;
}

export const isBlocked = (type: BlocklistType, value: string | null | undefined) =>
  Boolean(value) && entries.value.some((e) => e.type === type && e.value === value!.toLowerCase());

/** `label` overrides the type's name in the block sheet, e.g. "Whole inbox". */
export type BlockTarget = { type: 'ip_hash' | 'email' | 'email_domain' | 'site'; value: string; label?: string };

export const TARGET_LABELS: Record<BlockTarget['type'], string> = {
  ip_hash: 'IP hash',
  email: 'Email address',
  email_domain: 'Email domain',
  site: 'Website',
};

/** Blocks one value and toasts the outcome. Resolves true when it's blocked. */
export async function block(target: BlockTarget, reason: string) {
  try {
    const saved = await api.addBlock({ type: target.type, value: target.value, reason });
    entries.value = [
      { type: saved.type, value: saved.value, reason: reason.trim() || null, createdAt: Date.now() },
      ...entries.value.filter((e) => !(e.type === saved.type && e.value === saved.value)),
    ];
    toast(`Blocked ${TARGET_LABELS[target.type].toLowerCase()} ${saved.value}.`);
    return true;
  } catch (err) {
    toast(friendlyError(err), 5000);
    return false;
  }
}

export async function unblock(entry: Pick<BlocklistEntryDto, 'type' | 'value'>) {
  try {
    await api.removeBlock(entry);
    entries.value = entries.value.filter((e) => !(e.type === entry.type && e.value === entry.value));
    toast(entry.type === 'user' ? 'Suspension lifted.' : `Unblocked ${entry.value}.`);
    return true;
  } catch (err) {
    toast(friendlyError(err), 5000);
    return false;
  }
}
