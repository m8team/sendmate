<script setup lang="ts">
/** Phishing guard: some post is held for review, or the whole form is under review. */
import InboxBanner from './InboxBanner.vue';
import { t } from '../../../i18n';

defineProps<{ flag: string | null; showReview: boolean }>();
const emit = defineEmits<{ review: [] }>();
</script>

<template>
  <InboxBanner class="notice-warn banner-slim" icon="alert" :title="flag ? t.inbox.banners.underReview : t.inbox.banners.someHeld">
    <p v-if="flag">{{ t.inbox.banners.flagged({ flag }) }}</p>
    <p v-else>{{ t.inbox.banners.heldBody }}</p>
    <div v-if="showReview" class="banner-act">
      <button type="button" class="btn btn-outline btn-sm" @click="emit('review')">{{ t.inbox.banners.reviewHeld }}</button>
    </div>
  </InboxBanner>
</template>

<style scoped>
.banner-act {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  flex: 0 1 auto;
}
@media (max-width: 720px) {
  .banner-act {
    flex-wrap: wrap;
  }
}
</style>
