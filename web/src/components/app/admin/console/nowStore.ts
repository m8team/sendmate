import { computed, ref } from 'vue';
import type { AdminNowDto } from '@sendm8/shared';
import { api } from '../../../../lib/api/endpoints';

/**
 * The /admin/now reading, shared by every console page: the banner (emergency switch, load shedding),
 * the nav's report and error counts, and the overview strip. Module state survives the dashboard's
 * client-side page swaps, so moving between pages doesn't refetch it more than once a minute.
 */
export const now = ref<AdminNowDto | null>(null);
export const nowError = ref('');
/** Where the last load got to. A failed load leaves the last reading in `now`, for the counts. */
export const nowStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
let loadedAt = 0;
let pending: Promise<AdminNowDto> | null = null;

/**
 * The emergency switch as last read: `on` (new no-account forms allowed) or `off`, `loading` while a
 * reading is on its way, and `unknown` when the last one failed. Never a state that wasn't just read:
 * after a toggle whose reload fails, the old reading can't say which way the switch is.
 */
export const switchState = computed<'on' | 'off' | 'loading' | 'unknown'>(() => {
  if (nowStatus.value === 'error') return 'unknown';
  if (nowStatus.value !== 'ready' || !now.value) return 'loading';
  return now.value.pause ? 'off' : 'on';
});

export async function loadNow(force = false): Promise<AdminNowDto | null> {
  if (!force && now.value && nowStatus.value === 'ready' && Date.now() - loadedAt < 60_000) return now.value;
  nowStatus.value = 'loading';
  pending ??= api.adminNow().finally(() => (pending = null));
  try {
    now.value = await pending;
    loadedAt = Date.now();
    nowError.value = '';
    nowStatus.value = 'ready';
  } catch (err) {
    nowError.value = err instanceof Error ? err.message : String(err);
    nowStatus.value = 'error';
  }
  return now.value;
}
