<script setup lang="ts">
/**
 * Stacked columns over time, drawn in HTML so text stays crisp at any width. Each column's slot is
 * its hover target; the readout lists every series at that point, values first. Arrow keys move
 * through the columns when the chart has focus. A table of the same numbers sits under it.
 */
import { computed, ref } from 'vue';

export interface Series {
  name: string;
  /** A CSS colour, normally a var(--series-n). */
  color: string;
}

const props = withDefaults(
  defineProps<{
    title: string;
    series: Series[];
    /** One row per column, oldest first; values in series order. */
    rows: { key: string; label: string; values: number[] }[];
    height?: number;
    /** Format a column key for the axis (sparse) and the readout. */
    format?: (key: string) => string;
  }>(),
  { height: 140, format: (key: string) => key },
);

const n = (value: number) => value.toLocaleString('en-GB');
const totals = computed(() => props.rows.map((r) => r.values.reduce((a, b) => a + b, 0)));

/** A clean axis top just above the busiest column, whose half is also a clean number. */
const top = computed(() => {
  const max = Math.max(1, ...totals.value);
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map((m) => Math.round(m * step)).find((v) => v >= max && v % 2 === 0) ?? Math.ceil(max / 2) * 2;
});
const ticks = computed(() => [0, top.value / 2, top.value]);

/** Label about six columns along the axis, always including the last. */
const labelEvery = computed(() => Math.max(1, Math.ceil(props.rows.length / 6)));
const showLabel = (i: number) => (props.rows.length - 1 - i) % labelEvery.value === 0;

const active = ref<number | null>(null);
const activeRow = computed(() => (active.value === null ? null : props.rows[active.value]));
const tipLeft = computed(() => (active.value === null ? 0 : ((active.value + 0.5) / props.rows.length) * 100));

function onKey(event: KeyboardEvent) {
  const last = props.rows.length - 1;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    const from = active.value ?? last;
    active.value = Math.min(last, Math.max(0, from + (event.key === 'ArrowRight' ? 1 : -1)));
  } else if (event.key === 'Escape') {
    active.value = null;
  }
}
</script>

<template>
  <figure class="cols">
    <figcaption class="cols-head">
      <span class="cols-title">{{ title }}</span>
      <span v-if="series.length > 1" class="cols-legend">
        <span v-for="s in series" :key="s.name" class="cols-key"><i :style="{ background: s.color }"></i>{{ s.name }}</span>
      </span>
    </figcaption>

    <div class="cols-plot" :style="{ height: `${height}px` }">
      <div class="cols-grid" aria-hidden="true">
        <span v-for="t in ticks" :key="t" class="cols-tick" :style="{ bottom: `${(t / top) * 100}%` }">
          <span class="cols-tick-label tabular">{{ n(t) }}</span>
        </span>
      </div>
      <div
        class="cols-bars"
        tabindex="0"
        role="group"
        :aria-label="`${title}. Use the arrow keys to read each column.`"
        @keydown="onKey"
        @pointerleave="active = null"
        @blur="active = null"
      >
        <div
          v-for="(row, i) in rows"
          :key="row.key"
          class="cols-slot"
          :class="{ 'is-active': active === i }"
          @pointerenter="active = i"
        >
          <div class="cols-bar" :style="{ height: `${(totals[i]! / top) * 100}%` }">
            <span
              v-for="(s, j) in series"
              v-show="row.values[j]"
              :key="s.name"
              class="cols-seg"
              :style="{ flexGrow: row.values[j], background: s.color }"
            ></span>
          </div>
        </div>
      </div>
      <div v-if="activeRow" class="cols-tip" role="status" :style="{ left: `${tipLeft}%` }">
        <p class="cols-tip-when">{{ format(activeRow.key) }}</p>
        <p v-for="(s, j) in series" :key="s.name" class="cols-tip-row">
          <i :style="{ background: s.color }"></i><strong class="tabular">{{ n(activeRow.values[j] ?? 0) }}</strong>
          <span>{{ s.name }}</span>
        </p>
      </div>
    </div>
    <div class="cols-axis" aria-hidden="true">
      <span v-for="(row, i) in rows" :key="row.key">{{ showLabel(i) ? row.label : '' }}</span>
    </div>

    <details class="cols-data">
      <summary>Data</summary>
      <div class="table-wrap">
        <table class="table">
          <caption class="sr-only">{{ title }}</caption>
          <thead>
            <tr>
              <th scope="col"></th>
              <th v-for="s in series" :key="s.name" scope="col" class="num">{{ s.name }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in [...rows].reverse()" :key="row.key">
              <th scope="row" class="mono">{{ format(row.key) }}</th>
              <td v-for="(s, j) in series" :key="s.name" class="num tabular">{{ n(row.values[j] ?? 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>

<style scoped>
.cols {
  margin: 0;
  min-width: 0;
}
.cols-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--s-2) var(--s-4);
  margin-bottom: var(--s-3);
}
.cols-title {
  font-size: var(--fs-sm);
  font-weight: 600;
}
.cols-legend {
  display: flex;
  gap: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.cols-key {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
.cols-key i,
.cols-tip-row i {
  display: inline-block;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 2px;
}
.cols-tip-row i {
  width: 0.75rem;
  height: 2px;
  border-radius: 1px;
}
.cols-plot {
  position: relative;
  margin-left: 2.25rem;
}
.cols-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.cols-tick {
  position: absolute;
  inset-inline: 0;
  border-top: 1px solid var(--chart-grid);
}
.cols-tick:first-child {
  border-top-color: var(--chart-axis);
}
.cols-tick-label {
  position: absolute;
  right: calc(100% + 0.4rem);
  top: -0.55rem;
  font-size: 0.6875rem;
  color: var(--fg-muted);
  white-space: nowrap;
}
.cols-bars {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: stretch;
  gap: 2px;
  outline-offset: 4px;
}
.cols-slot {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  cursor: default;
}
.cols-slot.is-active {
  background: color-mix(in srgb, var(--fg) 6%, transparent);
  border-radius: 3px;
}
.cols-bar {
  display: flex;
  flex-direction: column-reverse;
  gap: 2px;
  width: min(24px, 100%);
  min-height: 0;
  /* The top of the stack is the data end: rounded. The baseline end stays square. */
  border-radius: 4px 4px 0 0;
  overflow: hidden;
}
.cols-seg {
  flex-basis: 0;
  min-height: 2px;
}
.cols-tip {
  position: absolute;
  bottom: calc(100% + 0.25rem);
  transform: translateX(-50%);
  z-index: 2;
  min-width: 8.5rem;
  padding: var(--s-2) var(--s-3);
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  background: var(--bg-raised);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
  font-size: var(--fs-xs);
  pointer-events: none;
  white-space: nowrap;
}
.cols-tip-when {
  color: var(--fg-muted);
  margin-bottom: 0.2rem;
}
.cols-tip-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.cols-tip-row span {
  color: var(--fg-muted);
}
.cols-axis {
  display: flex;
  gap: 2px;
  margin: 0.35rem 0 0 2.25rem;
  font-size: 0.6875rem;
  color: var(--fg-muted);
}
.cols-axis span {
  flex: 1 1 0;
  min-width: 0;
  text-align: center;
  white-space: nowrap;
  overflow: visible;
}
/* The last label is wider than its column: let it spill left, not past the
   chart's edge, or a phone scrolls sideways. */
.cols-axis span:last-child {
  display: flex;
  justify-content: flex-end;
}
.cols-data {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.cols-data summary {
  cursor: pointer;
  width: fit-content;
}
.cols-data .table-wrap {
  max-height: 14rem;
  overflow: auto;
  margin-top: var(--s-2);
}
.num {
  text-align: right;
}
</style>
