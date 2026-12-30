<script setup lang="ts">
/**
 * The Lists page (/app/lists): a header with the count and "New list", then one row per list, or an empty
 * state that says what a list is. `?new=1` (the sidebar's + next to Lists) opens the New list dialog.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from '../ui/Icon.vue';
import ListTable from './lists/ListTable.vue';
import NewListDialog from './lists/NewListDialog.vue';
import { listsSubtitle } from './lists/listHelpers';
import { toForm } from '../../lib/api/adapters';
import { friendlyError } from '../../lib/api/errors';
import { guardSession } from '../../lib/api/session';
import { DATA_REFRESHED, FORMS_CHANGED, invalidate, loadForms } from '../../lib/api/store';
import type { Form } from '../../lib/api/types';
import { t } from '../../i18n';

const loading = ref(true);
const error = ref('');
const lists = ref<Form[]>([]);
const creating = ref(false);

async function load() {
  // Only the first load shows skeletons; later ones (a change, a background refresh) swap quietly.
  if (!lists.value.length) loading.value = true;
  error.value = '';
  try {
    if (!(await guardSession())) return;
    const dtos = await loadForms();
    lists.value = dtos.filter((d) => d.kind === 'list').map((d) => toForm(d));
    loading.value = false;
  } catch (err) {
    error.value = friendlyError(err);
    loading.value = false;
  }
}

function onFormsChanged() {
  invalidate('forms');
  load();
}

function onRefreshed(e: Event) {
  if ((e as CustomEvent<{ key: string }>).detail.key === 'forms') load();
}

/** Closing the dialog drops `?new=1`, so a reload or Back doesn't open it again. */
function closeDialog() {
  creating.value = false;
  const url = new URL(location.href);
  if (!url.searchParams.has('new')) return;
  url.searchParams.delete('new');
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

onMounted(() => {
  window.addEventListener(FORMS_CHANGED, onFormsChanged);
  window.addEventListener(DATA_REFRESHED, onRefreshed);
  if (new URLSearchParams(location.search).get('new') === '1') creating.value = true;
  load();
});
onBeforeUnmount(() => {
  window.removeEventListener(FORMS_CHANGED, onFormsChanged);
  window.removeEventListener(DATA_REFRESHED, onRefreshed);
});

const subtitle = computed(() => (lists.value.length ? listsSubtitle(lists.value) : ''));
</script>

<template>
  <div :aria-busy="loading ? 'true' : undefined">
    <header class="app-head">
      <div>
        <h1 class="app-title">{{ t.lists.rack.title }}</h1>
        <p class="app-sub">
          <span v-if="loading" class="skel" style="width: 8rem; height: 0.9rem"></span>
          <template v-else-if="!error">{{ subtitle }}</template>
        </p>
      </div>
      <button type="button" class="btn btn-signal btn-sm" @click="creating = true"><Icon name="plus" :size="16" /> {{ t.lists.newList }}</button>
    </header>

    <div v-if="error" class="notice notice-signal" role="alert">
      <span class="notice-icon"><Icon name="alert" :size="18" /></span>
      <p class="notice-title">{{ t.lists.rack.loadFailed }}</p>
      <div class="notice-body">
        <p>{{ error }}</p>
        <p><button type="button" class="btn btn-outline btn-sm" @click="onFormsChanged"><Icon name="refresh" :size="16" /> {{ t.common.tryAgain }}</button></p>
      </div>
    </div>

    <div v-else-if="!loading && !lists.length" class="lr-empty">
      <h2 class="lr-empty-title">{{ t.lists.rack.emptyTitle }}</h2>
      <p class="lr-empty-body">{{ t.lists.create.sub }}</p>
      <div class="cluster lr-empty-actions">
        <button type="button" class="btn btn-signal btn-sm" @click="creating = true"><Icon name="plus" :size="16" /> {{ t.lists.newList }}</button>
        <a class="btn btn-ghost btn-sm" href="/docs/lists/">{{ t.lists.rack.howItWorks }} <Icon name="arrow-right" :size="16" /></a>
      </div>
    </div>

    <template v-else>
      <p class="lr-note"><Icon name="info" :size="15" /> {{ t.lists.rack.sub }}</p>
      <ListTable :lists="lists" :loading="loading" />
    </template>

    <NewListDialog v-if="creating" @close="closeDialog" />
  </div>
</template>

<style scoped>
.lr-note {
  display: flex;
  align-items: flex-start;
  gap: var(--s-2);
  margin-bottom: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.lr-note :deep(svg) {
  flex: none;
  margin-top: 0.1rem;
}
.lr-empty {
  display: grid;
  justify-items: start;
  gap: var(--s-1);
  padding: var(--s-6) var(--s-5);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}
.lr-empty-title {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.lr-empty-body {
  max-width: 40rem;
  margin-bottom: var(--s-3);
  color: var(--fg-muted);
}
.lr-empty-actions {
  --cluster: var(--s-2);
}
</style>
