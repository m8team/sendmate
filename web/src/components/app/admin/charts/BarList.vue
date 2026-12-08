<script setup lang="ts">
/**
 * A ranked list with a bar per row: label, bar, value. One series, so no legend; the title names
 * it. Bars share one scale (the largest row, or `max` when given, e.g. the top of a funnel).
 * `note` prints a second, quieter figure after the value (a share, a rate).
 */
import { computed } from 'vue';

const props = defineProps<{
  title?: string;
  rows: { label: string; value: number; note?: string; title?: string }[];
  max?: number;
  empty?: string;
}>();

const scale = computed(() => Math.max(1, props.max ?? 0, ...props.rows.map((r) => r.value)));
const n = (value: number) => value.toLocaleString('en-GB');
</script>

<template>
  <div class="bl">
    <p v-if="title" class="bl-title">{{ title }}</p>
    <p v-if="!rows.length" class="bl-empty">{{ empty ?? 'Nothing yet.' }}</p>
    <ul v-else role="list" class="bl-rows">
      <li v-for="row in rows" :key="row.label" :title="row.title">
        <span class="bl-label">{{ row.label }}</span>
        <span class="bl-track"><span class="bl-bar" :style="{ width: `${Math.max((row.value / scale) * 100, row.value ? 1.5 : 0)}%` }"></span></span>
        <span class="bl-value tabular">{{ n(row.value) }}<span v-if="row.note" class="bl-note">{{ row.note }}</span></span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.bl {
  min-width: 0;
}
.bl-title {
  font-size: var(--fs-sm);
  font-weight: 600;
  margin-bottom: var(--s-3);
}
.bl-empty {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.bl-rows {
  display: grid;
  gap: 0.45rem;
}
.bl-rows li {
  display: grid;
  grid-template-columns: minmax(5.5rem, 9rem) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--s-3);
  font-size: var(--fs-xs);
}
.bl-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bl-track {
  height: 8px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--series-1) 14%, transparent);
  overflow: hidden;
}
.bl-bar {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: var(--series-1);
}
.bl-value {
  min-width: 2.5rem;
  text-align: right;
}
.bl-note {
  display: inline-block;
  min-width: 2.6rem;
  margin-left: 0.4rem;
  color: var(--fg-muted);
}
</style>
