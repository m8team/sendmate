<script setup lang="ts">
/**
 * "Need more?" beside a limit: asks what they need and what they'd pay for it, in the rail's feedback dialog
 * (FeedbackDialog.vue). Shown only where that dialog is, so a self-hosted copy never sends its users to sendm8.com.
 */
import { site } from '../../../config/site';
import { t } from '../../../i18n';
import { NEED_MORE, feedbackEndpoint, type NeedMoreDetail } from './feedback';

const offered = feedbackEndpoint(site.feedbackEndpoint, location.origin) !== null;

function ask(e: MouseEvent) {
  window.dispatchEvent(new CustomEvent<NeedMoreDetail>(NEED_MORE, { detail: { opener: e.currentTarget as HTMLElement } }));
}
</script>

<template>
  <button v-if="offered" type="button" class="need-more" aria-haspopup="dialog" @click="ask">{{ t.shell.needMore.open }}</button>
</template>

<style scoped>
.need-more {
  width: fit-content;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fg-muted);
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.need-more:hover {
  color: var(--fg);
}
</style>
