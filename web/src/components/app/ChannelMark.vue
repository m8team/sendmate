<script setup lang="ts">
/** A channel's icon on its own strand colour. Decorative: always put the channel's name beside it. */
import Icon from '../ui/Icon.vue';
import type { ChannelType } from '../../lib/api/types';
import { channelMeta } from './SettingsChannelRules';

withDefaults(defineProps<{ type: ChannelType; size?: 'sm' | 'md'; off?: boolean }>(), { size: 'sm' });
</script>

<template>
  <span class="cm" :class="[`cm-${size}`, { 'is-off': off }]" :style="{ '--strand': `var(--strand-${type})` }" aria-hidden="true">
    <Icon :name="channelMeta[type].icon" :size="size === 'md' ? 20 : 14" />
  </span>
</template>

<style scoped>
.cm {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: var(--r-1);
  background: var(--strand);
  color: var(--on-strand);
}
.cm-md {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--r-2);
}
.cm.is-off {
  background: var(--bg-deep);
  color: var(--fg-muted);
}
</style>
