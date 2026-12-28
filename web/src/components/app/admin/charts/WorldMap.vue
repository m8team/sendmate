<script setup lang="ts">
/**
 * A world map with a circle per country, sized by area. The circles are HTML over the drawn land, so the
 * smallest stays visible on a phone. The pointer picks the nearest circle, since Europe's sit close
 * together; arrow keys go through them busiest first. A table of every country sits under it.
 */
import { computed, ref, watch } from 'vue';
import { circleAt, mapCircles, placeName, type CountryCount } from './worldMap';
import { LAND, MAP_HEIGHT, MAP_WIDTH } from './worldShapes';

const props = defineProps<{ title: string; /** What's counted, e.g. "submissions". */ unit: string; rows: CountryCount[] }>();

const n = (value: number) => value.toLocaleString('en-GB');
const circles = computed(() => mapCircles(props.rows));
const total = computed(() => props.rows.reduce((sum, r) => sum + r.value, 0));
const share = (value: number) => {
  const percent = (value / Math.max(1, total.value)) * 100;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
};

const active = ref<string | null>(null);
const shown = computed(() => circles.value.find((c) => c.country === active.value) ?? null);
watch(() => props.rows, () => (active.value = null));

/** How far from a circle still counts, in pixels: about a fingertip. */
const REACH = 16;
function onPointer(event: PointerEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
  if (!box.width) return;
  const x = ((event.clientX - box.left) / box.width) * 100;
  const y = ((event.clientY - box.top) / box.height) * 100;
  active.value = circleAt(circles.value, x, y, (REACH / box.width) * 100)?.country ?? null;
}
/** A finger lifting leaves too, but what it tapped should stay up. */
function onLeave(event: PointerEvent) {
  if (event.pointerType !== 'touch') active.value = null;
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') active.value = null;
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  const at = circles.value.findIndex((c) => c.country === active.value);
  const next = at < 0 ? 0 : Math.min(circles.value.length - 1, Math.max(0, at + (event.key === 'ArrowRight' ? 1 : -1)));
  active.value = circles.value[next]?.country ?? null;
}
</script>

<template>
  <figure class="wm">
    <div
      class="wm-map"
      :style="{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }"
      tabindex="0"
      role="group"
      :aria-label="`${title}. Use the arrow keys to read each country, busiest first.`"
      @pointermove="onPointer"
      @pointerdown="onPointer"
      @pointerleave="onLeave"
      @keydown="onKey"
      @blur="active = null"
    >
      <svg class="wm-land" :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`" aria-hidden="true"><path :d="LAND" /></svg>
      <span
        v-for="c in circles"
        :key="c.country"
        class="wm-circle"
        :class="{ 'is-active': c.country === active }"
        :data-country="c.country"
        :style="{ left: `${c.x}%`, top: `${c.y}%`, width: `max(6px, ${c.size}cqw)` }"
      ></span>
      <div v-if="shown" class="wm-tip" :class="{ 'is-below': shown.y < 30 }" role="status" :style="{ left: `${shown.x}%`, top: `${shown.y}%`, '--shift': `${-shown.x}%` }">
        <strong class="tabular">{{ n(shown.value) }}</strong> {{ shown.name }} <span>{{ share(shown.value) }}</span>
      </div>
    </div>
    <details class="wm-data">
      <summary>All countries</summary>
      <div class="table-wrap">
        <table class="table">
          <caption class="sr-only">{{ title }}</caption>
          <thead>
            <tr>
              <th scope="col">Country</th>
              <th scope="col" class="num wm-unit">{{ unit }}</th>
              <th scope="col" class="num">Share</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.country">
              <th scope="row">{{ placeName(r.country) }}</th>
              <td class="num tabular">{{ n(r.value) }}</td>
              <td class="num tabular">{{ share(r.value) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>

<style scoped>
.wm {
  margin: 0;
  min-width: 0;
}
.wm-map {
  position: relative;
  container-type: inline-size;
  outline-offset: 4px;
}
.wm-land {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.wm-land path {
  fill: color-mix(in srgb, var(--fg) 13%, var(--bg));
  stroke: var(--bg);
  stroke-width: 0.6;
}
.wm-circle {
  position: absolute;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: color-mix(in srgb, var(--series-1) 72%, transparent);
  box-shadow: 0 0 0 1px var(--bg);
  pointer-events: none;
}
.wm-circle.is-active {
  z-index: 1;
  background: var(--series-1);
  box-shadow: 0 0 0 2px var(--fg);
}
.wm-tip {
  position: absolute;
  z-index: 2;
  /* Shifted by its own place across the map, so it never runs off either side. */
  transform: translate(var(--shift), calc(-100% - 1.6rem));
  padding: var(--s-2) var(--s-3);
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  background: var(--bg-raised);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
  font-size: var(--fs-xs);
  white-space: nowrap;
  pointer-events: none;
}
.wm-tip.is-below {
  transform: translate(var(--shift), 1.6rem);
}
.wm-tip span {
  color: var(--fg-muted);
}
.wm-data {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.wm-data summary {
  cursor: pointer;
  width: fit-content;
}
.wm-data .table-wrap {
  max-height: 16rem;
  overflow: auto;
  margin-top: var(--s-2);
}
.wm-unit::first-letter {
  text-transform: uppercase;
}
.num {
  text-align: right;
}
</style>
