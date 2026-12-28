<script setup lang="ts">
/** Where submissions and new accounts come from, on a map with the busiest countries listed beside it. Part of Pulse, on its period. */
import { computed, ref } from 'vue';
import type { AdminPulseDto } from '@sendm8/shared';
import BarList from './charts/BarList.vue';
import WorldMap from './charts/WorldMap.vue';
import { offMap, placeName } from './charts/worldMap';

const props = defineProps<{ pulse: AdminPulseDto }>();

const VIEWS = [
  { key: 'submissions', label: 'Submissions', unit: 'submissions' },
  { key: 'accounts', label: 'New users', unit: 'accounts' },
] as const;
const view = ref<(typeof VIEWS)[number]>(VIEWS[0]);

const rows = computed(() =>
  view.value.key === 'submissions'
    ? props.pulse.countries.map((c) => ({ country: c.country, value: c.submissions }))
    : props.pulse.accountCountries.map((c) => ({ country: c.country, value: c.accounts })),
);
const total = computed(() => rows.value.reduce((sum, r) => sum + r.value, 0));
const known = computed(() => rows.value.filter((r) => r.country !== '??'));
const top = computed(() => known.value.slice(0, 10).map((r) => ({ label: placeName(r.country), value: r.value })));
const missing = computed(() => offMap(rows.value));
const n = (value: number) => value.toLocaleString('en-GB');
</script>

<template>
  <div class="aw" :class="`is-${view.key}`">
    <div class="aw-head">
      <p class="pv-h">Where they come from</p>
      <div class="pv-range" role="radiogroup" aria-label="Show on the map">
        <button
          v-for="v in VIEWS"
          :key="v.key"
          type="button"
          role="radio"
          :aria-checked="view.key === v.key"
          class="pv-range-btn"
          :class="{ 'is-on': view.key === v.key }"
          @click="view = v"
        >
          {{ v.label }}
        </button>
      </div>
    </div>
    <div class="aw-body">
      <WorldMap :title="`${view.label} by country, last ${pulse.days} days`" :unit="view.unit" :rows="rows" />
      <BarList title="Busiest countries" :rows="top" :empty="view.key === 'submissions' ? 'No submissions in this period.' : 'No new accounts with a known country in this period.'" />
    </div>
    <p class="pv-sub">
      <template v-if="view.key === 'accounts'">
        A user’s country is an estimate: accounts don’t record one, so it’s where the first message a browser sent to one of their forms came from.
      </template>
      <template v-if="missing">{{ n(missing) }} of {{ n(total) }} {{ view.unit }} {{ missing === 1 ? 'isn’t' : 'aren’t' }} on the map because the country isn’t known.</template>
    </p>
  </div>
</template>

<style scoped src="./pulse.css"></style>
<style scoped>
.aw.is-accounts {
  /* The colour accounts have in the charts above. */
  --series-1: var(--series-3);
}
.aw-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-2) var(--s-4);
  margin-bottom: var(--s-3);
}
.aw-head .pv-h {
  margin-bottom: 0;
}
.aw-body {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--s-5) var(--s-6);
  align-items: start;
  margin-bottom: var(--s-3);
}
@media (max-width: 900px) {
  .aw-body {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
