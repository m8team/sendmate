<script setup lang="ts">
/** "said: AI tool / Muse · built with: Muse", for an account or a no-account owner (sources.ts). Nothing when neither is known. */
import { computed } from 'vue';
import type { AdminSourceInfo } from '@sendm8/shared';
import { builtText, saidText } from './sources';

const props = defineProps<{ info: AdminSourceInfo | undefined }>();
const said = computed(() => saidText(props.info));
const built = computed(() => builtText(props.info));
</script>

<template>
  <span v-if="said || built" class="src muted">
    <span v-if="said">said: <span class="src-value">{{ said }}</span></span>
    <span v-if="said && built" aria-hidden="true"> · </span>
    <span v-if="built" title="From the page hosts of their newest submissions and sign-ups">built with: <span class="src-value">{{ built }}</span></span>
  </span>
</template>

<style scoped>
.src-value {
  color: var(--fg);
}
</style>
