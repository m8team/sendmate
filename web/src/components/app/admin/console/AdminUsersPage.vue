<script setup lang="ts">
/** /app/admin/users: find an account by email, name or id, newest first. */
import { onMounted, ref } from 'vue';
import type { AdminUserListItem } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { HEARD_FROM_LABELS } from '../../../../lib/heardFrom';
import { ago } from '../pulse';
import AdminFrame from './AdminFrame.vue';
import { peopleCount, userLink } from './consoleRules';

const q = ref('');
const rows = ref<AdminUserListItem[]>([]);
const cursor = ref<string | null>(null);
const loading = ref(true);
const error = ref('');
const clock = ref(Date.now());
const heard = (s: string | null) => (s ? (HEARD_FROM_LABELS[s as keyof typeof HEARD_FROM_LABELS] ?? s) : '');

async function load(more = false) {
  loading.value = true;
  error.value = '';
  try {
    const page = await api.adminUsers(q.value.trim(), more ? cursor.value : null);
    rows.value = more ? [...rows.value, ...page.data] : page.data;
    cursor.value = page.nextCursor;
    clock.value = Date.now();
    history.replaceState(history.state, '', `${location.pathname}${q.value.trim() ? `?q=${encodeURIComponent(q.value.trim())}` : ''}`);
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  q.value = new URLSearchParams(location.search).get('q') ?? '';
  void load();
});
</script>

<template>
  <AdminFrame page="users" title="Users" sub="Accounts, newest first. Search by email, name or id.">
    <form class="us-search" role="search" @submit.prevent="load()">
      <label class="sr-only" for="us-q">Search users</label>
      <input id="us-q" v-model="q" type="search" class="input" placeholder="name@example.com" autocomplete="off" spellcheck="false" />
      <button type="submit" class="btn btn-sm"><Icon name="search" :size="16" /> Search</button>
    </form>
    <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="loading && !rows.length" class="skel" style="height: 12rem" aria-hidden="true"></div>
    <p v-else-if="!rows.length" class="office-empty">No accounts match.</p>
    <ul v-else role="list" class="us-list" :class="{ 'is-loading': loading }">
      <li v-for="u in rows" :key="u.id">
        <a :href="userLink(u.id)" class="us-row">
          <span class="us-email mono">{{ u.email }}</span>
          <span class="us-meta">
            <span>{{ u.name }}</span>
            <span v-if="u.suspended" class="tag tag-signal">Suspended</span>
            <span class="muted">{{ u.forms }} form{{ u.forms === 1 ? '' : 's' }}<template v-if="u.lists"> · {{ u.lists }} list{{ u.lists === 1 ? '' : 's' }} with {{ peopleCount(u.people) }}</template></span>
            <span v-if="u.heardFrom" class="muted">· {{ heard(u.heardFrom) }}</span>
          </span>
          <span class="us-stats muted">joined {{ ago(u.createdAt, clock) }}<template v-if="u.lastSeenAt"> · last seen {{ ago(u.lastSeenAt, clock) }}</template></span>
        </a>
      </li>
    </ul>
    <button v-if="cursor" type="button" class="btn btn-outline btn-sm us-more" :aria-disabled="loading ? 'true' : undefined" @click="load(true)">Load more</button>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped>
.us-search {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--s-2);
  margin-bottom: var(--s-4);
}
.us-list {
  display: grid;
  border-top: 1px solid var(--line);
}
.us-list.is-loading {
  opacity: 0.55;
}
.us-row {
  display: grid;
  gap: 0.2rem;
  padding: var(--s-3) var(--s-2);
  border-bottom: 1px solid var(--line);
  color: inherit;
  text-decoration: none;
}
.us-row:hover {
  background: var(--bg-sunk);
}
.us-email {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.us-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem var(--s-2);
  font-size: var(--fs-xs);
}
.us-stats {
  font-size: var(--fs-2xs);
}
.us-more {
  margin-top: var(--s-4);
}
</style>
