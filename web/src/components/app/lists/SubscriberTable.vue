<script setup lang="ts">
/**
 * The people on a list, newest first: a search by address, one row per sign-up (their place on the list,
 * what they agreed to and any other fields under the address), "Load more", and a remove button per row.
 * The page owns the data.
 */
import Icon from '../../ui/Icon.vue';
import { formatCount } from '../settings/settingsHelpers';
import { ago, fullTime, isoDate } from '../InboxUtils';
import { fieldsLine } from './listHelpers';
import type { Subscriber } from '../../../lib/api/types';
import { t } from '../../../i18n';

defineProps<{ items: Subscriber[]; state: 'loading' | 'ready' | 'error'; error: string; hasMore: boolean; loadingMore: boolean }>();
const query = defineModel<string>('query', { required: true });
const emit = defineEmits<{ more: []; remove: [person: Subscriber]; retry: [] }>();

const now = Date.now();
</script>

<template>
  <section class="app-section">
    <div class="st-head">
      <h2 class="app-section-title">{{ t.lists.people.title }}</h2>
      <label for="st-search" class="sr-only">{{ t.lists.people.search }}</label>
      <input id="st-search" v-model="query" class="input st-search" type="search" autocomplete="off" spellcheck="false" :placeholder="t.lists.people.search" />
    </div>

    <div v-if="state === 'error'" class="notice notice-signal" role="alert">
      <span class="notice-icon"><Icon name="alert" :size="18" /></span>
      <p class="notice-title">{{ t.lists.people.loadFailed }}</p>
      <div class="notice-body">
        <p>{{ error }}</p>
        <p><button type="button" class="btn btn-outline btn-sm" @click="emit('retry')"><Icon name="refresh" :size="16" /> {{ t.common.tryAgain }}</button></p>
      </div>
    </div>

    <div v-else-if="state === 'loading' && !items.length" class="st-skel" aria-busy="true" :aria-label="t.lists.people.loading">
      <span v-for="n in 4" :key="n" class="skel" style="height: 2.5rem"></span>
    </div>

    <p v-else-if="!items.length" class="st-empty">{{ query.trim() ? t.lists.people.noMatches({ q: query.trim() }) : t.lists.people.empty }}</p>

    <div v-else class="table-wrap" :aria-busy="state === 'loading' ? 'true' : undefined">
      <table class="table">
        <thead>
          <tr>
            <th scope="col" class="st-pos">#</th>
            <th scope="col">{{ t.lists.people.colEmail }}</th>
            <th scope="col">{{ t.lists.people.colName }}</th>
            <th scope="col">{{ t.lists.people.colSignedUp }}</th>
            <th scope="col" class="st-source">{{ t.lists.people.colSource }}</th>
            <th scope="col"><span class="sr-only">{{ t.lists.people.colActions }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in items" :key="s.id">
            <td class="st-pos">{{ formatCount(s.position) }}</td>
            <td>
              <div class="st-who">
                <span class="st-email">{{ s.email }}</span>
                <span v-if="s.consent" class="st-extra">{{ t.lists.people.consent({ text: s.consent }) }}</span>
                <span v-if="s.fields.length" class="st-extra">{{ fieldsLine(s.fields) }}</span>
              </div>
            </td>
            <td>{{ s.name ?? '' }}</td>
            <td class="st-when">
              <time :datetime="isoDate(s.createdAt)" :title="fullTime(s.createdAt)">{{ ago(s.createdAt, now) }}</time>
            </td>
            <td class="st-source">
              <a v-if="s.sourceUrl" :href="s.sourceUrl" target="_blank" rel="noopener noreferrer nofollow">{{ s.source }}</a>
              <template v-else>{{ s.source ?? '' }}</template>
            </td>
            <td class="st-act">
              <button type="button" class="icon-btn" :aria-label="t.lists.people.removeLabel({ email: s.email })" :title="t.common.remove" @click="emit('remove', s)">
                <Icon name="trash" :size="15" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="hasMore && state === 'ready'" class="st-more">
      <button type="button" class="btn btn-outline btn-sm" :aria-disabled="loadingMore ? 'true' : undefined" @click="emit('more')">
        {{ loadingMore ? t.common.loading : t.lists.people.loadMore }}
      </button>
    </p>
  </section>
</template>

<style scoped>
.st-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-2) var(--s-4);
  margin-bottom: var(--s-3);
}
.st-head .app-section-title {
  margin-bottom: 0;
}
.st-search {
  width: min(18rem, 100%);
}
.st-skel {
  display: grid;
  gap: var(--s-2);
}
.st-empty {
  padding: var(--s-5) 0;
  color: var(--fg-muted);
}
.st-who {
  display: grid;
  gap: 0.125rem;
  /* The address may break anywhere, so without a floor the other columns squeeze it to a few letters a line. */
  min-width: 11rem;
  max-width: 28rem;
}
.st-email {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.st-extra {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}
.st-pos {
  width: 1%;
  text-align: end;
  font-weight: 700;
  white-space: nowrap;
}
.st-when,
.st-source {
  color: var(--fg-muted);
  white-space: nowrap;
}
.st-source a {
  color: inherit;
}
.st-act {
  text-align: end;
}
.st-act .icon-btn {
  margin-block: -0.4rem;
  color: var(--fg-muted);
}
.st-act .icon-btn:hover {
  color: var(--signal-text);
}
.st-more {
  margin-top: var(--s-3);
}
/* On a phone the place and the page a sign-up came from go, to leave the address room. The export keeps the page, in sign-up order. */
@media (max-width: 40rem) {
  .st-pos,
  .st-source {
    display: none;
  }
  .table {
    font-size: var(--fs-xs);
  }
  .table :is(th, td) {
    padding-inline: var(--s-2);
  }
  .table :is(th, td):nth-child(2) {
    padding-inline-start: 0;
  }
  .st-who {
    min-width: 9.5rem;
  }
  /* Stays in reach when a long name pushes the table wider than the screen. */
  .table .st-act {
    position: sticky;
    inset-inline-end: 0;
    padding-inline: 0;
    background: var(--bg);
  }
}
@media (max-width: 360px) {
  /* The delete column runs a little into the page margin, so the time isn't cut. */
  .table-wrap {
    margin-inline-end: calc(var(--s-3) * -1);
  }
  .table :is(th, td) {
    padding-inline: var(--s-1);
    white-space: normal;
  }
  .st-who {
    min-width: 9.75rem;
  }
}
</style>
