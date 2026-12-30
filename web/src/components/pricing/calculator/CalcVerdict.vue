<script setup lang="ts">
import type { Verdict } from './calcLogic';

defineProps<{ verdict: Verdict }>();
</script>

<template>
  <div class="verdict" aria-live="polite" aria-atomic="true">
    <span class="tag" :class="{ 'tag-ok': verdict.tone === 'ok', 'tag-warn': verdict.tone === 'warn', 'tag-signal': verdict.tone === 'signal' }">
      {{ verdict.stamp }}
    </span>
    <p class="verdict-head">{{ verdict.head }}</p>
    <p class="verdict-body">{{ verdict.body }}</p>
  </div>
</template>

<style scoped>
.verdict {
  min-height: 14rem;
}
.verdict-head {
  margin-top: var(--s-3);
  font-size: var(--fs-title);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: var(--track-heading);
  text-wrap: balance;
}
.verdict-body {
  margin-top: var(--s-3);
  max-width: 56ch;
  color: var(--fg-muted);
}

@media (max-width: 1200px) {
  .verdict {
    min-height: 17.5rem;
  }
}
@media (max-width: 960px) {
  .verdict {
    min-height: 0;
  }
}
</style>
