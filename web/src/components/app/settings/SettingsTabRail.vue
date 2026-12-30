<script setup lang="ts">
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

const { tabs, tab, selectTab, onTabKey, tabHasError, chans, isList } = useFormSettings();
</script>

<template>
  <div class="fs-tabs" role="tablist" :aria-label="isList ? t.lists.settings.tabsLabel : t.settings.tabs.label">
    <button
      v-for="tb in tabs"
      :id="`fs-tab-${tb.id}`"
      :key="tb.id"
      type="button"
      role="tab"
      class="fs-tab"
      :class="{ 'is-danger': tb.id === 'danger' }"
      :aria-selected="tab === tb.id"
      :aria-controls="`fs-panel-${tb.id}`"
      :tabindex="tab === tb.id ? 0 : -1"
      @click="selectTab(tb.id)"
      @keydown="onTabKey"
    >
      <span class="fs-tab-label">{{ tb.label }}</span>
       <span v-if="tb.id === 'channels'" class="fs-tab-count" :aria-label="t.settings.tabs.channelCount({ n: chans.length })">{{ chans.length }}</span>
      <span v-if="tabHasError(tb.id)" class="fs-tab-err" aria-hidden="true">!</span><span v-if="tabHasError(tb.id)" class="sr-only">{{ t.settings.tabs.hasError }}</span>
    </button>
  </div>
</template>

<style scoped>
.fs-tabs {
  display: flex;
  gap: var(--s-5);
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
  scrollbar-width: none;
}
.fs-tabs::-webkit-scrollbar {
  display: none;
}
.fs-tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  margin-bottom: -1px;
  min-height: 2.75rem;
  padding: var(--s-2) 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--fg-muted);
  font-size: var(--fs-sm);
  font-weight: 500;
}
.fs-tab:hover {
  color: var(--fg);
}
.fs-tab[aria-selected='true'] {
  color: var(--fg);
  font-weight: 600;
  border-bottom-color: var(--fg);
}
.fs-tab-count {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.fs-tab-err {
  display: inline-grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  background: var(--signal);
  color: var(--on-signal);
  font-size: 0.8125rem;
  line-height: 1;
  font-weight: 700;
}
.fs-tab.is-danger {
  margin-inline-start: auto;
}
.fs-tab.is-danger[aria-selected='true'] {
  color: var(--signal-text);
  border-bottom-color: var(--signal);
}
</style>
