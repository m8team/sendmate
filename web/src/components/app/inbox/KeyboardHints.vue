<script setup lang="ts">
/** A cheat sheet for the shortcuts useInboxKeyboard handles. Hidden on touch screens. */
import { t } from '../../../i18n';
</script>

<template>
  <p class="keys" aria-hidden="true">
    <span><kbd class="kbd">j</kbd><kbd class="kbd">k</kbd> {{ t.inbox.keys.move }}</span>
    <span><kbd class="kbd">↵</kbd> {{ t.inbox.keys.open }}</span>
    <span><kbd class="kbd">s</kbd> {{ t.inbox.keys.star }}</span>
    <span><kbd class="kbd">x</kbd> {{ t.inbox.keys.select }}</span>
    <span><kbd class="kbd">/</kbd> {{ t.inbox.keys.search }}</span>
  </p>
</template>

<style scoped>
.keys {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.8rem;
  padding: 0.6rem var(--s-4);
  border-top: 1px solid var(--line);
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.keys .kbd {
  margin-inline-end: 0.15rem;
  color: var(--fg);
  font-size: var(--fs-2xs);
}
@media (pointer: coarse) {
  .keys {
    display: none;
  }
}
@media (max-width: 720px) {
  .keys {
    display: none;
  }
}
</style>
