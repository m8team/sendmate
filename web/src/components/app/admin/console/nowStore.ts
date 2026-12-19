import { ref } from 'vue';
import type { AdminNowDto } from '@sendm8/shared';
import { api } from '../../../../lib/api/endpoints';

/**
 * The /admin/now reading, shared by every console page: the banner (emergency switch, load shedding),
 * the nav's report and error counts, and the overview strip. Module state survives the dashboard's
 * client-side page swaps, so moving between pages doesn't refetch it more than once a minute.
 */
export const now = ref<AdminNowDto | null>(null);
export const nowError = ref('');
let loadedAt = 0;
let pending: Promise<AdminNowDto> | null = null;

export async function loadNow(force = false): Promise<AdminNowDto | null> {
  if (!force && now.value && Date.now() - loadedAt < 60_000) return now.value;
  pending ??= api.adminNow().finally(() => (pending = null));
  try {
    now.value = await pending;
    loadedAt = Date.now();
    nowError.value = '';
  } catch (err) {
    nowError.value = err instanceof Error ? err.message : String(err);
  }
  return now.value;
}
