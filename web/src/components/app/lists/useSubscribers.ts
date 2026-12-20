import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { api } from '../../../lib/api/endpoints';
import { toSubscriber } from '../../../lib/api/adapters';
import { friendlyError } from '../../../lib/api/errors';
import { announceFormsChanged, markStale, peek } from '../../../lib/api/store';
import type { Subscriber } from '../../../lib/api/types';
import { toast } from '../../../lib/toast';
import { t } from '../../../i18n';

const PAGE_SIZE = 50;
const SEARCH_DELAY_MS = 250;

/**
 * The people on one list for its page: newest first, a page at a time, narrowed by an address search.
 * Removing someone updates the count here and tells the rest of the dashboard the list changed.
 */
export function useSubscribers(listId: string, initialTotal: number) {
  const items = ref<Subscriber[]>([]);
  const nextCursor = ref<string | null>(null);
  const total = ref(initialTotal);
  const query = ref('');
  const state = ref<'loading' | 'ready' | 'error'>('loading');
  const error = ref('');
  const loadingMore = ref(false);
  /** Bumped by each fresh load, so an answer to an older search can't land on a newer one. */
  let seq = 0;

  /** The first page for the current search. What's showing stays until the answer arrives. */
  async function reload() {
    const mine = ++seq;
    state.value = 'loading';
    try {
      const page = await api.listSubscribers(listId, { q: query.value, limit: PAGE_SIZE });
      if (mine !== seq) return;
      items.value = page.data.map(toSubscriber);
      nextCursor.value = page.nextCursor;
      total.value = page.total;
      state.value = 'ready';
      // The sidebar and the Lists page show the count they last fetched. People sign up from outside the
      // dashboard, so when this fresh total differs from theirs, have them fetch again.
      const known = peek<{ id: string; subscriberCount?: number }[]>('forms')?.find((f) => f.id === listId)?.subscriberCount;
      if (known !== undefined && known !== page.total) announceFormsChanged();
    } catch (err) {
      if (mine !== seq) return;
      error.value = friendlyError(err);
      state.value = 'error';
    }
  }

  async function more() {
    if (!nextCursor.value || loadingMore.value) return;
    const mine = seq;
    loadingMore.value = true;
    try {
      const page = await api.listSubscribers(listId, { q: query.value, cursor: nextCursor.value, limit: PAGE_SIZE });
      if (mine !== seq) return;
      items.value.push(...page.data.map(toSubscriber));
      nextCursor.value = page.nextCursor;
      total.value = page.total;
    } catch (err) {
      toast(t.inbox.list.loadMoreFailed({ reason: friendlyError(err) }));
    } finally {
      loadingMore.value = false;
    }
  }

  /** The rail, the forms page and the cached list read the count: have them fetch it again. */
  function changed() {
    markStale(`form:${listId}`);
    announceFormsChanged();
  }

  async function remove(person: Subscriber) {
    if (!window.confirm(t.lists.people.confirmRemove({ email: person.email }))) return;
    try {
      await api.deleteSubscriber(listId, person.id);
      items.value = items.value.filter((s) => s.id !== person.id);
      total.value = Math.max(0, total.value - 1);
      changed();
      toast(t.lists.people.removed({ email: person.email }));
    } catch (err) {
      toast(t.lists.people.removeFailed({ error: friendlyError(err) }));
    }
  }

  /** After "Remove an address": who went isn't known here, so start again from the top. */
  function removedByAddress() {
    changed();
    reload();
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(query, () => {
    clearTimeout(timer);
    timer = setTimeout(reload, SEARCH_DELAY_MS);
  });
  onMounted(reload);
  onBeforeUnmount(() => clearTimeout(timer));

  return reactive({ items, nextCursor, total, query, state, error, loadingMore, reload, more, remove, removedByAddress });
}
