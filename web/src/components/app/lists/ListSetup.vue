<script setup lang="ts">
/**
 * How to put a list on a site: its endpoint, a sign-up form to copy, and where the public count is.
 * `folded`: closed behind its heading, for a list that already has people on it.
 */
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import { countUrl, signUpSnippet } from './listHelpers';
import { escapeHtml } from '../settings/settingsHelpers';
import { t } from '../../../i18n';

const props = defineProps<{ endpoint: string; folded?: boolean }>();

const snippet = computed(() => signUpSnippet(props.endpoint, t.lists.setup.snippetButton));
</script>

<template>
  <component :is="folded ? 'details' : 'section'" class="app-section ls" :class="{ 'ls-fold': folded }">
    <component :is="folded ? 'summary' : 'div'" class="ls-head">
      <h2 class="app-section-title">{{ t.lists.setup.title }}</h2>
    </component>
    <div class="ls-body">
      <p class="ls-text" v-html="t.lists.setup.intro"></p>
      <div class="codebar" role="group" :aria-label="t.lists.setup.endpoint">
        <code>{{ endpoint }}</code>
        <button type="button" class="btn copy-btn" :class="folded ? 'btn-outline' : 'btn-signal'" :data-copy="endpoint" :data-copy-toast="t.inbox.topbar.endpointCopied">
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
    </div>
  </component>
</template>

<style scoped>
.ls {
  max-width: 46rem;
}
/* minmax(0, …): the endpoint and the snippet scroll inside their own boxes and can't widen the page on a phone. */
.ls-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-3);
  margin-top: var(--s-3);
}
.ls .app-section-title {
  margin-bottom: 0;
}
/* Folded: a bordered row that opens on a click, with the browser's own open/closed marker. */
.ls-fold {
  padding: 0 var(--s-4);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}
.ls-fold > summary {
  padding-block: var(--s-3);
  cursor: pointer;
}
.ls-fold > summary::marker {
  color: var(--fg-muted);
}
.ls-fold > summary .app-section-title {
  display: inline;
  margin-inline-start: var(--s-1);
}
.ls-fold .ls-body {
  margin-top: 0;
  padding-bottom: var(--s-4);
}
.ls-fold:not([open]) .ls-body {
  display: none;
}
.ls-text {
  font-size: var(--fs-sm);
  color: var(--fg-muted);
}
</style>
