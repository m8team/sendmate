<script setup lang="ts">
/**
 * The trend line in a stat tile: a thin line with a faint wash beneath, no axes. Decorative; the
 * tile's number and delta carry the meaning, so it's hidden from assistive tech.
 */
import { computed } from 'vue';

const props = withDefaults(defineProps<{ values: number[]; color?: string }>(), { color: 'var(--series-1)' });

const W = 100;
const H = 28;
const points = computed(() => {
  const v = props.values;
  if (v.length < 2) return [];
  const max = Math.max(...v);
  const min = Math.min(0, ...v);
  const span = max - min || 1;
  return v.map((value, i) => [(i / (v.length - 1)) * W, H - 2 - ((value - min) / span) * (H - 4)] as const);
});
const line = computed(() => points.value.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(''));
const area = computed(() => (points.value.length ? `${line.value}L${W},${H}L0,${H}Z` : ''));
</script>

<template>
  <svg v-if="points.length" class="spark" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" aria-hidden="true">
    <path :d="area" :fill="color" fill-opacity="0.07" />
    <path :d="line" fill="none" :stroke="color" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<style scoped>
.spark {
  display: block;
  width: 100%;
  height: 28px;
  overflow: visible;
}
</style>
