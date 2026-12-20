<script setup lang="ts">
/** How to put a list on a site: its endpoint, a sign-up form to copy, and where the public count is. */
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import { countUrl, signUpSnippet } from './listHelpers';
import { escapeHtml } from '../settings/settingsHelpers';
import { t } from '../../../i18n';

const props = defineProps<{ endpoint: string }>();

const snippet = computed(() => signUpSnippet(props.endpoint, t.lists.setup.snippetButton));
</script>

<template>
  <section class="app-section ls">
    <h2 class="app-section-title">{{ t.lists.setup.title }}</h2>
    <p class="ls-text" v-html="t.lists.setup.intro"></p>
    <div class="endpoint" role="group" :aria-label="t.lists.setup.endpoint">
      <span class="endpoint-url">{{ endpoint }}</span>
      <button type="button" class="btn btn-ghost btn-sm copy-btn" :data-copy="endpoint" :data-copy-toast="t.inbox.topbar.endpointCopied">
        <span class="copy-idle"><Icon name="copy" :size="16" /><span>{{ t.common.copy }}</span></span>
        <span class="copy-done" aria-hidden="true"><Icon name="check" :size="16" /><span>{{ t.common.copied }}</span></span>
      </button>
    </div>
    <div class="codeblock codeblock-compact">
      <div class="cb-head">
        <span class="label cb-name">HTML</span>
        <button type="button" class="btn btn-ghost btn-xs copy-btn" :data-copy="snippet" :data-copy-toast="t.lists.setup.snippetCopied">
          <span class="copy-idle"><Icon name="copy" :size="14" /><span>{{ t.common.copy }}</span></span>
          <span class="copy-done" aria-hidden="true"><Icon name="check" :size="14" /><span>{{ t.common.copied }}</span></span>
        </button>
      </div>
      <div class="cb-body"><pre><code>{{ snippet }}</code></pre></div>
    </div>
    <p class="ls-text" v-html="t.lists.setup.countNote({ url: escapeHtml(countUrl(endpoint)) })"></p>
  </section>
</template>

<style scoped>
.ls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-3);
  max-width: 46rem;
}
.ls .app-section-title {
  margin-bottom: 0;
}
.ls-text {
  font-size: var(--fs-sm);
  color: var(--fg-muted);
}
</style>
