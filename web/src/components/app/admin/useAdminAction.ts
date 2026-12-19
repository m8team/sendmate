import { reactive } from 'vue';
import { friendlyError } from '../../../lib/api/errors';
import { toast } from '../../../lib/toast';

/**
 * Runs an admin action once at a time per key, toasting the outcome.
 * `busy[key]` drives the button's aria-disabled while it runs.
 */
export function useAdminAction() {
  const busy = reactive<Record<string, boolean>>({});

  /** `done` is the toast on success; a function gets what `work` returned, to say what was stored. */
  async function run<T>(key: string, work: () => Promise<T>, done: string | ((result: T) => string)) {
    if (busy[key]) return false;
    busy[key] = true;
    try {
      const result = await work();
      toast(typeof done === 'function' ? done(result) : done);
      return true;
    } catch (err) {
      toast(friendlyError(err));
      return false;
    } finally {
      busy[key] = false;
    }
  }

  return { busy, run };
}
