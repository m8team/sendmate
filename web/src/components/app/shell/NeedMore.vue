<script setup lang="ts">
/**
 * "Need more?" beside a limit: asks which paid extras they'd want and whether they'd pay, in the rail's feedback
 * dialog (FeedbackDialog.vue). Shown only where that dialog is, so a self-hosted copy never sends its users to
 * sendm8.com. `lead` is a sentence before the link, and `label` the link's own words.
 */
import { site } from '../../../config/site';
import { t } from '../../../i18n';
import { NEED_MORE, feedbackEndpoint, type NeedMoreDetail } from './feedback';

defineProps<{ lead?: string; label?: string }>();

const offered = feedbackEndpoint(site.feedbackEndpoint, location.origin) !== null;

function ask(e: MouseEvent) {
  window.dispatchEvent(new CustomEvent<NeedMoreDetail>(NEED_MORE, { detail: { opener: e.currentTarget as HTMLElement } }));
}
</script>

<template>
  <template v-if="offered">
    <template v-if="lead">{{ lead }}{{ ' ' }}</template>
    <button type="button" class="need-more" aria-haspopup="dialog" @click="ask">{{ label ?? t.shell.needMore.open }}</button>
  </template>
</template>

<style scoped>
.need-more {
  width: fit-content;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fg-muted);
  font: inherit;
  text-align: start;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.need-more:hover {
  color: var(--fg);
}
</style>
