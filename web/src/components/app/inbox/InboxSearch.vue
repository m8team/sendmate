<script setup lang="ts">
/** Search submissions (contents or ID). The parent debounces; this just holds the text and the focus. */
import { ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { t } from '../../../i18n';

const query = defineModel<string>({ required: true });
const input = ref<HTMLInputElement | null>(null);

function clear() {
  query.value = '';
  input.value?.focus();
}

defineExpose({ input, clear });
</script>

<template>
  <div class="search">
    <label for="inbox-search" class="sr-only">{{ t.inbox.list.search }}</label>
    <Icon name="search" :size="16" class="search-ico" />
    <input
      id="inbox-search"
      ref="input"
      v-model="query"
      class="input search-input"
      type="search"
      autocomplete="off"
      spellcheck="false"
      :placeholder="t.inbox.list.search"
    />
    <kbd v-if="!query" class="kbd search-kbd" aria-hidden="true">/</kbd>
    <button v-else type="button" class="search-clear" :aria-label="t.inbox.list.clearSearch" @click="clear"><Icon name="x" :size="16" /></button>
  </div>
</template>

<style scoped>
.search {
  position: relative;
}
.search-ico {
  position: absolute;
  inset-inline-start: 0.65rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--fg-muted);
  pointer-events: none;
}
.search-input {
  padding-inline-start: 2.1rem;
  padding-inline-end: 2.2rem;
}
.search-input::-webkit-search-cancel-button {
  display: none;
}
.search-kbd {
  position: absolute;
  inset-inline-end: 0.6rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--fg-muted);
}
.search-clear {
  position: absolute;
  inset-inline-end: 0.35rem;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 1.9rem;
  height: 1.9rem;
  border: 0;
  background: transparent;
  color: var(--fg-muted);
  border-radius: var(--r-1);
}
.search-clear:hover {
  color: var(--fg);
}
@media (pointer: coarse) {
  .search-kbd {
    display: none;
  }
}
</style>
