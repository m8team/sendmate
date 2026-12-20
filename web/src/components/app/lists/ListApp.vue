<script setup lang="ts">
/**
 * A list's page: how many signed up, then what the owner needs next. Until someone signs up that's adding
 * it to a site. After that it's the people and removing them, with the setup folded away at the bottom.
 * The note that sendm8 never emails them stays at the top either way.
 */
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import ListSetup from './ListSetup.vue';
import ListStateNotice from './ListStateNotice.vue';
import RemoveAddress from './RemoveAddress.vue';
import SubscriberTable from './SubscriberTable.vue';
import { useSubscribers } from './useSubscribers';
import { formStatusTag } from '../inbox/formStatus';
import { formatCount } from '../settings/settingsHelpers';
import { api } from '../../../lib/api/endpoints';
import type { Form } from '../../../lib/api/types';
import { t } from '../../../i18n';

const props = defineProps<{ form: Form }>();

const people = useSubscribers(props.form.id, props.form.subscriberCount);
const count = computed(() => t.lists.page.count({ n: people.total, count: formatCount(people.total) }));
const tag = computed(() => formStatusTag(props.form.status));
const hasPeople = computed(() => people.total > 0);
</script>

<template>
  <header class="app-head">
    <div>
      <h1 class="app-title">{{ form.name }}</h1>
      <p class="app-sub">
        {{ count }}
        <span v-if="form.status !== 'active'" class="tag" :class="tag.cls">{{ tag.text }}</span>
      </p>
    </div>
    <a class="btn btn-outline btn-sm" :href="api.listExportUrl(form.id)" download><Icon name="download" :size="16" /> {{ t.lists.page.exportCsv }}</a>
  </header>

  <div class="lp">
    <ListStateNotice :form="form" />

    <div class="notice notice-accent">
      <span class="notice-icon"><Icon name="info" :size="18" /></span>
      <p class="notice-title">{{ t.lists.noEmail.title }}</p>
      <div class="notice-body">
        <p>{{ t.lists.noEmail.body }}</p>
      </div>
    </div>

    <ListSetup v-if="!hasPeople" :endpoint="form.endpoint" />

    <SubscriberTable
      v-model:query="people.query"
      :items="people.items"
      :state="people.state"
      :error="people.error"
      :has-more="people.nextCursor !== null"
      :loading-more="people.loadingMore"
      @more="people.more"
      @remove="people.remove"
      @retry="people.reload"
    />

    <!-- With nobody on the list there's nobody to remove. -->
    <RemoveAddress v-if="hasPeople" :list-id="form.id" @removed="people.removedByAddress" />

    <ListSetup v-if="hasPeople" :endpoint="form.endpoint" folded />
  </div>
</template>

<style scoped>
.lp {
  display: grid;
  /* minmax(0, …): a long endpoint or the snippet scrolls inside its own box and can't widen the page on a phone. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-6);
}
/* The grid spaces the sections, not their own margins. */
.lp > .app-section {
  margin-top: 0;
}
</style>
