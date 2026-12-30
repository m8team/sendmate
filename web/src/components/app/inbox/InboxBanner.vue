<script setup lang="ts">
/** A slim notice strip across the top of the inbox. Tone classes (notice-warn…) fall through. */
import Icon from '../../ui/Icon.vue';
import type { IconName } from '../../ui/icons';

defineProps<{ icon: IconName; title: string }>();
</script>

<template>
  <div class="notice banner" role="note">
    <span class="notice-icon"><Icon :name="icon" :size="20" /></span>
    <p class="notice-title">{{ title }}</p>
    <div class="notice-body banner-body">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* A strip across the pane: its icon starts on the same line as the breadcrumb above it. */
.banner {
  padding: var(--s-3) var(--app-gutter);
  border-bottom: 1px solid var(--line);
  border-radius: 0;
}
.banner-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2) var(--s-5);
}
/* the body is a row: copy on the left, a control on the right */
.banner-body > :slotted(*) {
  margin-top: 0;
}
.banner-body > :slotted(p) {
  flex: 1 1 28rem;
  margin: 0;
}
/* Only a title and its buttons: one line where there's room. */
@media (min-width: 721px) {
  .banner-line {
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
  }
  .banner-line .notice-icon {
    grid-row: auto;
    padding-top: 0;
  }
  .banner-line .banner-body {
    grid-column: 3;
  }
}
</style>
