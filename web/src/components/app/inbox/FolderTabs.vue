<script setup lang="ts">
/** Inbox / Unread / Starred / Spam / Held / All, as ARIA tabs with arrow keys, Home and End. */
import { tabKeyTarget, type Filter, type FolderTab } from './folders';
import { t } from '../../../i18n';

const props = defineProps<{ tabs: FolderTab[]; filter: Filter }>();
/** `focus` is true when the keyboard moved, so the new tab should take focus. */
const emit = defineEmits<{ select: [key: Filter, focus: boolean] }>();

function onKey(e: KeyboardEvent) {
  const next = tabKeyTarget(
    props.tabs.map((tab) => tab.key),
    props.filter,
    e.key,
  );
  if (!next) return;
  e.preventDefault();
  emit('select', next, true);
}
</script>

<template>
  <div class="tabs" role="tablist" :aria-label="t.inbox.filterLabel" @keydown="onKey">
    <button
      v-for="tab in tabs"
      :id="`tab-${tab.key}`"
      :key="tab.key"
      type="button"
      role="tab"
      class="tab"
      :aria-selected="filter === tab.key"
      :tabindex="filter === tab.key ? 0 : -1"
      aria-controls="inbox-rows"
      @click="emit('select', tab.key, false)"
    >
      {{ tab.label }} <span v-if="tab.count" class="tab-n mono">{{ tab.count }}</span>
    </button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 2px;
  overflow-x: auto;
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar {
  display: none;
}
.tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.55rem;
  border: 0;
  border-radius: var(--r-2);
  background: transparent;
  color: var(--fg-muted);
  font-size: var(--fs-sm);
  font-weight: 500;
}
.tab:hover {
  color: var(--fg);
  background: var(--bg-sunk);
}
.tab[aria-selected='true'] {
  background: var(--bg-deep);
  color: var(--fg);
  font-weight: 600;
}
.tab-n {
  font-family: var(--font-text);
  font-size: var(--fs-xs);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--fg-muted);
}
</style>
