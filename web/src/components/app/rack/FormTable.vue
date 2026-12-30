<script setup lang="ts">
/**
 * The forms table: column heads, one FormRow per form (or placeholders while loading), or the empty state.
 * `hasLists`: the owner has sign-up lists, so the empty state points to them.
 */
import Icon from '../../ui/Icon.vue';
import NeedMore from '../shell/NeedMore.vue';
import FormRow from './FormRow.vue';
import { fmtN, type RackRow } from './rackRows';
import { t } from '../../../i18n';

defineProps<{ loading: boolean; rows: RackRow[]; now: number; hasLists?: boolean }>();
</script>

<template>
  <div v-if="!loading && !rows.length" class="ft-empty">
    <p class="ft-empty-title">{{ t.rack.table.emptyTitle }}</p>
    <p class="ft-empty-body">{{ t.rack.table.emptyBody }}</p>
    <a class="btn btn-signal btn-sm" href="/app/onboarding"><Icon name="plus" :size="16" /> {{ t.rack.newForm }}</a>
    <p v-if="hasLists" class="ft-empty-lists">
      <a href="/app/lists"><Icon name="list" :size="16" /> {{ t.rack.table.listsElsewhere }}</a>
    </p>
  </div>

  <template v-else>
    <div class="ft" role="table" :aria-label="t.rack.table.label">
      <div class="ft-row ft-head" role="row">
        <span role="columnheader">{{ t.rack.table.colForm }}</span>
        <span role="columnheader" class="num">{{ t.rack.table.colUnread }}</span>
        <span role="columnheader" class="num">{{ t.rack.table.colMonth }}</span>
        <span role="columnheader">{{ t.rack.table.colLast }}</span>
        <span role="columnheader"><span class="sr-only">{{ t.rack.table.colEndpoint }}</span></span>
      </div>
      <template v-if="loading">
        <div v-for="n in 3" :key="n" class="ft-row ft-skel" role="row" aria-hidden="true">
          <span class="skel" :style="{ width: `${30 + n * 8}%`, height: '0.9rem' }"></span>
          <span class="skel num-skel"></span>
          <span class="skel num-skel"></span>
          <span class="skel" style="width: 4rem; height: 0.8rem"></span>
          <span></span>
        </div>
      </template>
      <FormRow v-for="r in rows" v-else :key="r.f.id" :row="r" :now="now" />
    </div>
    <p v-if="!loading" class="ft-limit">{{ t.rack.table.monthlyLimit({ limit: fmtN(rows[0].f.monthlyLimit) }) }} <NeedMore /></p>
  </template>
</template>

<style scoped>
.ft {
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
/* FormRow's root is also a .ft-row, so this grid reaches it. */
.ft :deep(.ft-row) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 4.5rem 8rem 8.5rem 2.5rem;
  column-gap: var(--s-5);
  align-items: center;
  padding: 0 var(--s-4);
}
.ft-head {
  min-height: 2.75rem;
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.num {
  text-align: end;
}
.ft-skel {
  min-height: 4.25rem;
  border-bottom: 1px solid var(--line);
}
.ft-skel:last-child {
  border-bottom: 0;
}
.num-skel {
  justify-self: end;
  width: 2.5rem;
  height: 0.8rem;
}

.ft-limit {
  margin-top: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}

.ft-empty {
  display: grid;
  justify-items: start;
  gap: var(--s-1);
  padding: var(--s-6) var(--s-5);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}
.ft-empty-title {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.ft-empty-body {
  margin-bottom: var(--s-3);
  color: var(--fg-muted);
}
.ft-empty-lists {
  margin-top: var(--s-3);
  font-size: var(--fs-sm);
}
.ft-empty-lists a {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  font-weight: 500;
}

@media (max-width: 760px) {
  .ft :deep(.ft-head) {
    display: none;
  }
  .ft :deep(.ft-skel) {
    grid-template-columns: minmax(0, 1fr) 2.5rem;
  }
  .ft-skel > :nth-child(n + 3) {
    display: none;
  }
}
</style>
