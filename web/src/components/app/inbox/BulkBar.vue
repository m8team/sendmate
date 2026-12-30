<script setup lang="ts">
/** Shown once anything is selected: select-all, how many, and the bulk actions. */
import Icon from '../../ui/Icon.vue';
import { t } from '../../../i18n';

defineProps<{
  pickedCount: number;
  visibleCount: number;
  allSelected: boolean;
  someSelected: boolean;
  busy: boolean;
  allStarred: boolean;
  allBlocked: boolean;
}>();
const emit = defineEmits<{ 'toggle-all': []; read: []; star: []; spam: []; delete: [] }>();
</script>

<template>
  <div class="selbar" :class="{ 'is-active': pickedCount }">
    <input
      type="checkbox"
      class="check"
      :checked="allSelected"
      :indeterminate="someSelected"
      :disabled="!visibleCount"
      :aria-label="allSelected ? t.inbox.bulk.deselectAll : t.inbox.bulk.selectAll({ n: visibleCount })"
      @change="emit('toggle-all')"
    />
    <template v-if="pickedCount">
      <span class="sel-n" aria-live="polite">{{ t.inbox.bulk.selected({ n: pickedCount }) }}</span>
      <div class="bulk">
        <button type="button" class="btn btn-ghost btn-xs" @click="emit('read')"><Icon name="eye" :size="14" /> {{ t.inbox.bulk.read }}</button>
        <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="busy ? 'true' : undefined" @click="emit('star')"><Icon name="star" :size="14" /> {{ allStarred ? t.inbox.bulk.unstar : t.inbox.bulk.star }}</button>
        <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="busy ? 'true' : undefined" @click="emit('spam')">
          <Icon :name="allBlocked ? 'check' : 'shield'" :size="14" /> {{ allBlocked ? t.inbox.bulk.notSpam : t.inbox.bulk.spam }}
        </button>
        <button type="button" class="btn btn-danger btn-xs" @click="emit('delete')"><Icon name="trash" :size="14" /> {{ t.common.delete }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.selbar {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-height: 2.4rem;
  margin-inline: calc(var(--s-4) * -1);
  padding: 0.2rem 0.9rem;
  border-top: 1px solid var(--line);
  background: var(--bg-sunk);
}
.check:indeterminate::before {
  transform: scale(1);
  clip-path: inset(40% 5% 40% 5%);
}
.sel-n {
  font-size: var(--fs-xs);
  font-weight: 600;
  white-space: nowrap;
}
.bulk {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  margin-inline-start: auto;
}
.bulk .btn-xs {
  padding-inline: 0.4rem;
  gap: 0.3rem;
}
.bulk .btn-danger {
  --btn-border: transparent;
}
/* Phones: words only, so the four actions stay on one line. */
@media (max-width: 720px) {
  .bulk .btn svg {
    display: none;
  }
}
</style>
