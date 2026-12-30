<script setup lang="ts">
/** "Deleted Ada." with Undo, pinned to the bottom of the list while the undo window is open. */
import Icon from '../../ui/Icon.vue';
import { t } from '../../../i18n';

defineProps<{ label: string }>();
const emit = defineEmits<{ undo: []; dismiss: [] }>();
</script>

<template>
  <div class="undo" role="status">
    <Icon name="trash" :size="16" />
    <span class="undo-text">{{ label }}</span>
    <button type="button" class="btn btn-outline btn-xs" @click="emit('undo')">{{ t.common.undo }}</button>
    <button type="button" class="undo-x" :aria-label="t.inbox.undo.dismiss" @click="emit('dismiss')"><Icon name="x" :size="14" /></button>
  </div>
</template>

<style scoped>
.undo {
  /* On the bar everything is in reverse. */
  --fg: var(--on-bar);
  --bg: var(--bar);
  --pale: var(--bar-hover);
  --line: var(--bar-hover);
  --fg-muted: var(--bar-muted);
  --focus-ring: var(--on-bar);
  position: absolute;
  inset-inline-start: var(--s-3);
  inset-inline-end: var(--s-3);
  bottom: 2.6rem;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  padding: 0.45rem;
  padding-inline-start: 0.9rem;
  background: var(--bar);
  color: var(--on-bar);
  border-radius: var(--r-3);
  font-size: var(--fs-sm);
  font-weight: 500;
  animation: undo-in var(--dur-3) var(--ease-out);
}
@keyframes undo-in {
  from {
    transform: translateY(8px);
    opacity: 0;
  }
}
.undo-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.undo-x {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  background: transparent;
  color: inherit;
}
@media (pointer: coarse) {
  .undo {
    bottom: var(--s-3);
  }
}
@media (max-width: 720px) {
  .undo {
    position: fixed;
    bottom: var(--s-4);
    inset-inline-start: var(--s-3);
    inset-inline-end: var(--s-3);
  }
}
</style>
