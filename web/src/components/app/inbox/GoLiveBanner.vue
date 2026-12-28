<script setup lang="ts">
/** Until a message arrives from the owner's website: the prompt or the HTML that puts the form on it. */
import { goLiveHtml, goLivePrompt } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import InboxBanner from './InboxBanner.vue';
import { t } from '../../../i18n';

defineProps<{ endpoint: string }>();
const emit = defineEmits<{ dismiss: [] }>();
</script>

<template>
  <InboxBanner class="notice-accent" icon="globe" :title="t.inbox.goLive.title">
    <p>{{ t.inbox.goLive.body }}</p>
    <div class="live-act">
      <button type="button" class="btn btn-outline btn-sm copy-btn" :data-copy="goLivePrompt(endpoint)" :data-copy-toast="t.inbox.goLive.promptCopied">
        <span class="copy-idle"><Icon name="copy" :size="16" /><span>{{ t.inbox.goLive.copyPrompt }}</span></span>
        <span class="copy-done" aria-hidden="true"><Icon name="check" :size="16" /><span>{{ t.common.copied }}</span></span>
      </button>
      <button type="button" class="btn btn-outline btn-sm copy-btn" :data-copy="goLiveHtml(endpoint)" :data-copy-toast="t.inbox.goLive.htmlCopied">
        <span class="copy-idle"><Icon name="copy" :size="16" /><span>{{ t.inbox.goLive.copyHtml }}</span></span>
        <span class="copy-done" aria-hidden="true"><Icon name="check" :size="16" /><span>{{ t.common.copied }}</span></span>
      </button>
      <button type="button" class="btn btn-ghost btn-sm" @click="emit('dismiss')">{{ t.inbox.banners.dismiss }}</button>
    </div>
  </InboxBanner>
</template>

<style scoped>
.live-act {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
  flex: 0 1 auto;
}
</style>
