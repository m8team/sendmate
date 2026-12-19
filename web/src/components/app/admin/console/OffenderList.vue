<script setup lang="ts">
/**
 * One "top offenders" list: the biggest groups in the window as ranked bars. Tapping a row filters
 * the feed by it; the lock opens the block sheet for it.
 */
import type { OffenderGroup } from '@sendm8/shared';
import BlockButton from './BlockButton.vue';
import type { BlockTarget } from './blocks';
import { isBlocked } from './blocks';

const props = defineProps<{
  title: string;
  groups: OffenderGroup[];
  /** Turns a group key into its row label. */
  label?: (g: OffenderGroup) => string;
  /** What tapping the row filters by. Without it the rows aren't buttons. */
  filter?: (g: OffenderGroup) => void;
  /** Keys are text people wrote (message groups): shown as plain text in their own direction. */
  userText?: boolean;
  blockAs?: (g: OffenderGroup) => BlockTarget | null;
  showUnconfirmed?: boolean;
}>();
const max = () => Math.max(1, ...props.groups.map((g) => g.count));
</script>

<template>
  <div class="ol">
    <p class="ol-title">{{ title }}</p>
    <p v-if="!groups.length" class="ol-empty">None in this window.</p>
    <ul v-else role="list" class="ol-rows">
      <li v-for="g in groups" :key="g.key" class="ol-row">
        <component
          :is="filter ? 'button' : 'div'"
          :type="filter ? 'button' : undefined"
          class="ol-pick"
          :title="filter ? `Show only ${g.key}` : undefined"
          @click="filter?.(g)"
        >
          <span class="ol-label" :class="{ mono: !userText }" :data-user-text="userText ? '' : undefined">{{ label ? label(g) : g.key }}</span>
          <span class="ol-track" aria-hidden="true"><span class="ol-bar" :style="{ width: `${Math.max((g.count / max()) * 100, 2)}%` }"></span></span>
          <span class="ol-value tabular">
            {{ g.count.toLocaleString('en-GB') }}<span v-if="showUnconfirmed && g.unconfirmed" class="ol-note">
              · {{ g.unconfirmed === g.count ? 'all' : g.unconfirmed.toLocaleString('en-GB') }} unconfirmed</span
            >
          </span>
        </component>
        <span v-if="blockAs && blockAs(g) && isBlocked(blockAs(g)!.type, blockAs(g)!.value)" class="tag tag-signal ol-blocked">Blocked</span>
        <BlockButton v-else-if="blockAs && blockAs(g)" :targets="[blockAs(g)]" label="" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ol {
  min-width: 0;
}
.ol-title {
  margin-bottom: var(--s-2);
  font-size: var(--fs-xs);
  font-weight: 600;
}
.ol-empty {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.ol-rows {
  display: grid;
  gap: 2px;
}
.ol-row {
  display: flex;
  align-items: center;
  gap: var(--s-1);
}
/* The label gets a line of its own, so a whole address or IP hash is readable on a phone. */
.ol-pick {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(2rem, 1fr) auto;
  align-items: center;
  gap: 0.15rem var(--s-2);
  min-height: 2.25rem;
  padding: 0.2rem 0.4rem;
  border: 0;
  border-radius: var(--r-2);
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--fs-xs);
  text-align: start;
  cursor: pointer;
}
.ol-pick:hover {
  background: var(--bg-sunk);
}
.ol-label {
  grid-column: 1 / -1;
  overflow-wrap: anywhere;
}
.ol-track {
  height: 0.5rem;
}
.ol-bar {
  display: block;
  height: 100%;
  border-radius: 0 4px 4px 0;
  /* The pulse's series-1 blue, one series so no legend; the list title names it. */
  background: #257de0;
}
:global(:root[data-theme='dark']) .ol-bar {
  background: #338ced;
}
.ol-value {
  font-weight: 600;
}
.ol-note {
  font-weight: 400;
  color: var(--fg-muted);
}
.ol-blocked {
  flex: none;
}
</style>
