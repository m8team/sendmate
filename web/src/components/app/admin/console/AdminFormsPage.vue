<script setup lang="ts">
/** /app/admin/forms: find a form or list by owner email, id, name or site, newest first, each tagged with which it is. */
import { onMounted, ref } from 'vue';
import type { AdminFormListItem } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { ago } from '../pulse';
import { formStatusTag } from '../adminRules';
import AdminFrame from './AdminFrame.vue';
import { formLink, FORM_STATUS_LABELS, KIND_LABELS } from './consoleRules';

const q = ref('');
const status = ref('');
const account = ref('');
const kind = ref('');
const rows = ref<AdminFormListItem[]>([]);
const cursor = ref<string | null>(null);
const loading = ref(true);
const error = ref('');
const clock = ref(Date.now());

async function load(more = false) {
  loading.value = true;
  error.value = '';
  try {
    const page = await api.adminForms({ q: q.value.trim(), status: status.value, account: account.value, kind: kind.value }, more ? cursor.value : null);
    rows.value = more ? [...rows.value, ...page.data] : page.data;
    cursor.value = page.nextCursor;
    clock.value = Date.now();
    const params = new URLSearchParams();
    if (q.value.trim()) params.set('q', q.value.trim());
    if (status.value) params.set('status', status.value);
    if (account.value) params.set('account', account.value);
    if (kind.value) params.set('kind', kind.value);
    history.replaceState(history.state, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  const params = new URLSearchParams(location.search);
  q.value = params.get('q') ?? '';
  status.value = params.get('status') ?? '';
  account.value = params.get('account') ?? '';
  kind.value = params.get('kind') === 'form' || params.get('kind') === 'list' ? params.get('kind')! : '';
  void load();
});
</script>

<template>
  <AdminFrame
    page="forms"
    title="Forms"
    sub="Forms and sign-up lists. Search by owner email, id, name or site. A site matches forms it posted to and lists it sent sign-ups to, among the newest 20,000 submissions and 20,000 sign-ups of the last 30 days."
  >
    <form class="fs-search" role="search" @submit.prevent="load()">
      <label class="sr-only" for="fs-q">Search forms and lists</label>
      <input id="fs-q" v-model="q" type="search" class="input" placeholder="name@gmail.com, abcd123456, shop.example.com" autocomplete="off" spellcheck="false" />
      <select v-model="status" class="select" aria-label="Status" @change="load()">
        <option value="">Any status</option>
        <option v-for="(label, value) in FORM_STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
      </select>
      <select v-model="kind" class="select" aria-label="Kind" @change="load()">
        <option value="">Forms and lists</option>
        <option value="form">Forms only</option>
        <option value="list">Lists only</option>
      </select>
      <select v-model="account" class="select" aria-label="Account" @change="load()">
        <option value="">Any owner</option>
        <option value="no">No account</option>
        <option value="yes">In an account</option>
      </select>
      <button type="submit" class="btn btn-sm"><Icon name="search" :size="16" /> Search</button>
    </form>

    <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="loading && !rows.length" class="skel" style="height: 12rem" aria-hidden="true"></div>
    <p v-else-if="!rows.length" class="office-empty">{{ kind === 'list' ? 'No lists match.' : kind === 'form' ? 'No forms match.' : 'No forms or lists match.' }}</p>
    <ul v-else role="list" class="fs-list" :class="{ 'is-loading': loading }">
      <li v-for="f in rows" :key="f.id">
        <a :href="formLink(f.id)" class="fs-row">
          <span class="fs-owner mono">{{ f.owner ?? 'No owner' }}</span>
          <span class="fs-meta">
            <span class="tag" :class="f.kind === 'list' ? 'tag-kind-list' : 'tag-plain'">{{ KIND_LABELS[f.kind] }}</span>
            <span class="tag" :class="formStatusTag[f.status]">{{ FORM_STATUS_LABELS[f.status] }}</span>
            <span class="tag tag-plain">{{ f.userId ? 'Account' : 'No account' }}</span>
            <span class="mono muted">{{ f.id }}</span>
            <span class="muted">{{ f.name }}</span>
          </span>
          <span v-if="f.kind === 'list'" class="fs-stats muted">
            made {{ ago(f.createdAt, clock) }} · {{ (f.people ?? 0).toLocaleString('en-GB') }} {{ f.people === 1 ? 'person' : 'people' }} on it<template v-if="f.lastSignUpAt"> · last sign-up {{ ago(f.lastSignUpAt, clock) }}</template>
          </span>
          <span v-else class="fs-stats muted">
            made {{ ago(f.createdAt, clock) }} · {{ f.submissionsMonth.toLocaleString('en-GB') }} this month<template v-if="f.lastSubmissionAt"> · last {{ ago(f.lastSubmissionAt, clock) }}</template>
          </span>
          <span v-if="f.flaggedReason" class="fs-flag"><Icon name="flag" :size="12" /> {{ f.flaggedReason }}</span>
        </a>
      </li>
    </ul>
    <button v-if="cursor" type="button" class="btn btn-outline btn-sm fs-more" :aria-disabled="loading ? 'true' : undefined" @click="load(true)">Load more</button>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped>
.fs-search {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto auto;
  gap: var(--s-2);
  margin-bottom: var(--s-4);
}
.fs-list {
  display: grid;
  border-top: 1px solid var(--line);
  transition: opacity 0.15s;
}
.fs-list.is-loading {
  opacity: 0.55;
}
.fs-row {
  display: grid;
  gap: 0.25rem;
  padding: var(--s-3) var(--s-2);
  border-bottom: 1px solid var(--line);
  color: inherit;
  text-decoration: none;
}
.fs-row:hover {
  background: var(--bg-sunk);
}
.fs-owner {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.fs-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem var(--s-2);
  font-size: var(--fs-xs);
}
.fs-stats {
  font-size: var(--fs-2xs);
}
.fs-flag {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: var(--fs-2xs);
  color: var(--signal-text);
}
.fs-more {
  margin-top: var(--s-4);
}
@media (max-width: 720px) {
  .fs-search {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .fs-search .input {
    grid-column: 1 / -1;
  }
  .fs-search .btn {
    grid-column: 1 / -1;
    justify-content: center;
  }
}
</style>
