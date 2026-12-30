<script setup lang="ts">
/**
 * /app/admin/lists: sign-up lists only, with what an operator asks of a list: how full it is against its
 * cap, how fast it's filling, where its sign-ups come from and whether its form asks for anything a waitlist
 * shouldn't. Counts, sites and field names only: who signed up is the owner's.
 */
import { onMounted, ref } from 'vue';
import type { AdminListListItem, AdminSourcesDto } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { ago } from '../pulse';
import { formStatusTag } from '../adminRules';
import AdminFrame from './AdminFrame.vue';
import { fillLevel, formLink, FORM_STATUS_LABELS, ofCap, userLink } from './consoleRules';
import { loadSources, sourceFor } from './sources';
import SourceLine from './SourceLine.vue';

const SORTS = { new: 'Newest', people: 'Most people', week: 'Most sign-ups this week' } as const;
type Sort = keyof typeof SORTS;

const q = ref('');
const status = ref('');
const account = ref('');
const sort = ref<Sort>('new');
const rows = ref<AdminListListItem[]>([]);
const cursor = ref<string | null>(null);
const loading = ref(true);
const error = ref('');
const clock = ref(Date.now());
const sources = ref<AdminSourcesDto | null>(null);
const n = (v: number) => v.toLocaleString('en-GB');

async function load(more = false) {
  loading.value = true;
  error.value = '';
  try {
    const page = await api.adminLists({ q: q.value.trim(), status: status.value, account: account.value, sort: sort.value === 'new' ? undefined : sort.value }, more ? cursor.value : null);
    rows.value = more ? [...rows.value, ...page.data] : page.data;
    cursor.value = page.nextCursor;
    clock.value = Date.now();
    void loadSources(rows.value).then((s) => (sources.value = s));
    const params = new URLSearchParams();
    if (q.value.trim()) params.set('q', q.value.trim());
    if (status.value) params.set('status', status.value);
    if (account.value) params.set('account', account.value);
    if (sort.value !== 'new') params.set('sort', sort.value);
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
  const asked = params.get('sort') ?? '';
  sort.value = asked in SORTS ? (asked as Sort) : 'new';
  void load();
});
</script>

<template>
  <AdminFrame
    page="lists"
    title="Lists"
    sub="Sign-up lists. Search by owner email, id, name or site. A site matches lists it sent sign-ups to, among the newest 20,000 sign-ups of the last 30 days."
  >
    <form class="ls-search" role="search" @submit.prevent="load()">
      <label class="sr-only" for="ls-q">Search lists</label>
      <input id="ls-q" v-model="q" type="search" class="input" placeholder="name@gmail.com, abcd123456, shop.example.com" autocomplete="off" spellcheck="false" />
      <select v-model="status" class="select" aria-label="Status" @change="load()">
        <option value="">Any status</option>
        <option v-for="(label, value) in FORM_STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
      </select>
      <select v-model="account" class="select" aria-label="Account" @change="load()">
        <option value="">Any owner</option>
        <option value="no">No account</option>
        <option value="yes">In an account</option>
      </select>
      <select v-model="sort" class="select" aria-label="Sort" @change="load()">
        <option v-for="(label, value) in SORTS" :key="value" :value="value">{{ label }}</option>
      </select>
      <button type="submit" class="btn btn-outline btn-sm"><Icon name="search" :size="16" /> Search</button>
    </form>
    <p class="ls-help">Counts only. Who signed up is the owner’s, and isn’t shown here. Sites and field names are read from each list’s newest 50 sign-ups.</p>

    <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="loading && !rows.length" class="skel" style="height: 12rem" aria-hidden="true"></div>
    <p v-else-if="!rows.length" class="office-empty">No lists match.<template v-if="q.trim()"> Looking for a form? <a :href="`/app/admin/forms?q=${encodeURIComponent(q.trim())}`">Search forms</a>.</template></p>
    <div v-else class="table-wrap" :class="{ 'is-loading': loading }">
      <table class="table office-stack ls-table">
        <caption class="sr-only">Lists, {{ SORTS[sort].toLowerCase() }} first. People against each list's cap, and sign-ups in the last 24 hours and 7 days.</caption>
        <thead>
          <tr>
            <th scope="col">List</th>
            <th scope="col" class="num">People</th>
            <th scope="col" class="num">24h</th>
            <th scope="col" class="num">7 days</th>
            <th scope="col">Newest</th>
            <th scope="col">Site</th>
            <th scope="col">Made</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in rows" :key="l.id">
            <td>
              <div class="ls-who">
              <a :href="formLink(l.id)" class="ls-owner">{{ l.owner ?? 'No owner' }}</a>
              <span class="ls-meta">
                <span class="tag" :class="formStatusTag[l.status]">{{ FORM_STATUS_LABELS[l.status] }}</span>
                <a v-if="l.userId" :href="userLink(l.userId)" class="tag tag-plain">Account</a>
                <span v-else class="tag tag-plain">No account</span>
                <span v-if="l.refusedFields.length" class="tag tag-signal" :title="`Refused: ${l.refusedFields.join(', ')}`"><Icon name="alert" :size="12" /> Asked for a password</span>
                <span v-if="l.watchFields.length" class="tag tag-warn" :title="l.watchFields.join(', ')">Asks for {{ l.watchFields.slice(0, 2).join(', ') }}<template v-if="l.watchFields.length > 2"> +{{ l.watchFields.length - 2 }}</template></span>
              </span>
              <span class="muted ls-name">{{ l.name }} · <span class="mono">{{ l.id }}</span></span>
              <span v-if="l.flaggedReason" class="ls-flag"><Icon name="flag" :size="12" /> {{ l.flaggedReason }}</span>
              <SourceLine class="ls-name" :info="sourceFor(sources, l)" />
              </div>
            </td>
            <td class="num tabular" data-label="People">
              {{ ofCap(l.people, l.cap) }}
              <span v-if="fillLevel(l.people, l.cap) === 'full'" class="tag tag-signal">Full</span>
              <span v-else-if="fillLevel(l.people, l.cap) === 'near'" class="tag tag-warn">Near cap</span>
            </td>
            <td class="num tabular" data-label="24h">{{ n(l.signUps24h) }}</td>
            <td class="num tabular" data-label="7 days">{{ n(l.signUps7d) }}</td>
            <td class="muted" data-label="Newest">{{ l.lastSignUpAt ? ago(l.lastSignUpAt, clock) : '—' }}</td>
            <td class="ls-site" data-label="Site">
              <a v-if="l.site" :href="`/app/admin/live?view=signups&window=7d&site=${encodeURIComponent(l.site)}`">{{ l.site }}</a>
              <span v-else class="muted">None named</span>
              <span v-if="l.sites > 1" class="muted"> +{{ l.sites - 1 }}</span>
            </td>
            <td class="muted" data-label="Made">{{ ago(l.createdAt, clock) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <button v-if="cursor" type="button" class="btn btn-outline btn-sm ls-more" :aria-disabled="loading ? 'true' : undefined" @click="load(true)">Load more</button>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped>
.ls-search {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto auto;
  gap: var(--s-2);
  margin-bottom: var(--s-2);
}
.ls-help {
  margin-bottom: var(--s-4);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.table-wrap {
  transition: opacity 0.15s;
}
.table-wrap.is-loading {
  opacity: 0.55;
}
.ls-table {
  font-size: var(--fs-xs);
}
.ls-table td {
  vertical-align: top;
}
.ls-table td.num {
  white-space: nowrap;
}
.ls-who {
  display: grid;
  gap: 0.25rem;
  min-width: 14rem;
  max-width: 24rem;
}
.ls-owner {
  font-size: var(--fs-sm);
  font-weight: 600;
  overflow-wrap: anywhere;
}
.ls-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem var(--s-2);
}
.ls-name {
  overflow-wrap: anywhere;
}
.ls-flag {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--signal-text);
}
.ls-site {
  max-width: 14rem;
  overflow-wrap: anywhere;
}
.ls-more {
  margin-top: var(--s-4);
}
@media (max-width: 720px) {
  .ls-search {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .ls-search .input,
  .ls-search .select:last-of-type,
  .ls-search .btn {
    grid-column: 1 / -1;
  }
  .ls-search .btn {
    justify-content: center;
  }
}
@media (max-width: 640px) {
  .ls-who {
    min-width: 0;
    max-width: none;
  }
}
</style>
