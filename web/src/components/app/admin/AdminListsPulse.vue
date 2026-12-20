<script setup lang="ts">
/**
 * Lists: the overview's own section for sign-up lists, on the same period as Pulse. Lists made and how far
 * they got, sign-ups per day, which lists are growing, the biggest and the nearly full, the sites sign-ups
 * come from and the newest lists. Counts, sites and owners only: who signed up is the owner's.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { PULSE_RANGES, type AdminListPulseDto, type AdminListSummary } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import Columns from './charts/Columns.vue';
import Sparkline from './charts/Sparkline.vue';
import BarList from './charts/BarList.vue';
import { ago, languageName, listFunnelRows, listTiles, longDay, shortDay } from './pulse';
import { pulseDays as days } from './pulseRange';
import { fillLevel, formLink, FORM_STATUS_LABELS, ofCap } from './console/consoleRules';

const pulse = ref<AdminListPulseDto | null>(null);
const loading = ref(false);
const loadError = ref('');
const n = (v: number) => v.toLocaleString('en-GB');

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    pulse.value = await api.adminListPulse(days.value);
  } catch (err) {
    loadError.value = friendlyError(err);
  } finally {
    loading.value = false;
  }
}
watch(days, () => void load());

const tileList = computed(() => (pulse.value ? listTiles(pulse.value) : []));
const signUpsChart = computed(() => (pulse.value?.daily ?? []).map((d) => ({ key: d.day, label: shortDay(d.day), values: [d.signUps] })));
const listsChart = computed(() => (pulse.value?.daily ?? []).map((d) => ({ key: d.day, label: shortDay(d.day), values: [d.listsNoAccount, d.lists - d.listsNoAccount] })));
const funnel = computed(() => (pulse.value ? listFunnelRows(pulse.value.funnel, pulse.value.funnelSize) : []));
const sites = computed(() => (pulse.value?.sites ?? []).map((s) => ({ label: s.site, value: s.signUps, note: `${n(s.lists)} ${s.lists === 1 ? 'list' : 'lists'}` })));
const languages = computed(() => (pulse.value?.languages ?? []).slice(0, 8).map((l) => ({ label: languageName(l.locale), value: l.lists })));

/** The three ranked tables, each with its own figure column. */
const tables = computed(() => {
  const p = pulse.value;
  if (!p) return [];
  return [
    { key: 'growing', title: `Most sign-ups, last ${p.days} days`, figure: 'Sign-ups', rows: p.growing as (AdminListSummary & { signUps?: number })[], empty: 'No sign-ups in this period.' },
    { key: 'biggest', title: 'Biggest lists', figure: '', rows: p.biggest as (AdminListSummary & { signUps?: number })[], empty: 'No list has anyone on it yet.' },
    { key: 'near', title: 'Near their cap (80% or more)', figure: '', rows: p.nearCap as (AdminListSummary & { signUps?: number })[], empty: 'No list is near its cap.' },
  ];
});

onMounted(load);
</script>

<template>
  <section class="office-section pulse" aria-labelledby="office-lists">
    <div class="office-bar">
      <h2 id="office-lists" class="office-title">Lists</h2>
      <div class="pv-controls">
        <div class="pv-range" role="radiogroup" aria-label="Period">
          <button
            v-for="r in PULSE_RANGES"
            :key="r"
            type="button"
            role="radio"
            :aria-checked="days === r"
            class="pv-range-btn"
            :class="{ 'is-on': days === r }"
            @click="days = r"
          >
            {{ r }} days
          </button>
        </div>
        <button type="button" class="btn btn-ghost btn-xs" @click="load"><Icon name="refresh" :size="14" /> Refresh</button>
      </div>
    </div>

    <p v-if="loadError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ loadError }}</p>
    <div v-else-if="!pulse" class="skel" style="height: 22rem" aria-hidden="true"></div>

    <div v-else class="pv-body" :class="{ 'is-loading': loading }">
      <p class="pv-period">
        Sign-up lists, last {{ pulse.days }} days against the {{ pulse.days }} before, UTC (the same period as Pulse) · now: {{ n(pulse.allTime.lists) }} lists with
        {{ n(pulse.allTime.people) }} people on them. Counts only: who signed up is the owner’s, and isn’t shown here.
      </p>

      <ul role="list" class="pv-tiles lp-tiles">
        <li v-for="t in tileList" :key="t.key" class="pv-tile">
          <p class="pv-label">{{ t.label }}</p>
          <p class="pv-value">
            {{ t.value }}
            <span v-if="t.delta" class="pv-delta" :class="t.delta.good ? 'is-good' : 'is-bad'">
              <span aria-hidden="true">{{ t.delta.up ? '▲' : '▼' }}</span> {{ t.delta.text }}
            </span>
          </p>
          <p v-if="t.sub" class="pv-sub">{{ t.sub }}</p>
          <Sparkline v-if="t.trend.length > 1" class="pv-spark" :values="t.trend" />
        </li>
      </ul>

      <div class="pv-charts">
        <Columns title="Sign-ups per day" :series="[{ name: 'Sign-ups', color: 'var(--series-1)' }]" :rows="signUpsChart" :format="longDay" />
        <Columns
          title="New lists per day"
          :series="[
            { name: 'No account', color: 'var(--series-1)' },
            { name: 'Account', color: 'var(--series-3)' },
          ]"
          :rows="listsChart"
          :format="longDay"
        />
      </div>

      <div class="pv-three">
        <BarList title="New-list funnel" :rows="funnel" :max="pulse.funnel.created" empty="No lists made in this period." />
        <BarList title="Sites sign-ups came from" :rows="sites" empty="No sign-up from a public site in this period." />
        <BarList title="Languages of new lists" :rows="languages" empty="No lists made in this period." />
      </div>

      <div class="lp-tables">
        <div v-for="t in tables" :key="t.key">
          <p class="pv-h">{{ t.title }}</p>
          <p v-if="!t.rows.length" class="office-empty">{{ t.empty }}</p>
          <div v-else class="table-wrap">
            <table class="table pv-table office-stack">
              <caption class="sr-only">{{ t.title }}. People against each list's cap.</caption>
              <thead>
                <tr>
                  <th scope="col">Owner · site</th>
                  <th v-if="t.figure" scope="col" class="num">{{ t.figure }}</th>
                  <th scope="col" class="num">People</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="l in t.rows" :key="l.id">
                  <td class="pv-who">
                    <a class="mono pv-mail" :href="formLink(l.id)">{{ l.owner ?? '—' }}</a><span v-if="l.account" class="pv-tag">account</span>
                    <span class="pv-site">{{ l.site ?? 'no site named' }}</span>
                  </td>
                  <td v-if="t.figure" class="num tabular" :data-label="t.figure">{{ n(l.signUps ?? 0) }}</td>
                  <td class="num tabular" data-label="People">
                    {{ ofCap(l.people, l.cap) }}
                    <span v-if="fillLevel(l.people, l.cap) === 'full'" class="pv-status is-disabled"> · full</span>
                    <span v-else-if="fillLevel(l.people, l.cap) === 'near'" class="pv-status is-pending_confirmation"> · near cap</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p class="pv-h">Newest lists</p>
          <p v-if="!pulse.recent.length" class="office-empty">No lists yet.</p>
          <div v-else class="table-wrap">
            <table class="table pv-table office-stack">
              <caption class="sr-only">The 12 newest lists</caption>
              <thead>
                <tr>
                  <th scope="col">Owner · site</th>
                  <th scope="col">Status</th>
                  <th scope="col" class="num">People</th>
                  <th scope="col" class="num">Made</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="l in pulse.recent" :key="l.id">
                  <td class="pv-who">
                    <a class="mono pv-mail" :href="formLink(l.id)">{{ l.owner ?? '—' }}</a><span v-if="l.account" class="pv-tag">account</span>
                    <span class="pv-site">{{ l.site ?? 'no sign-ups yet' }}</span>
                  </td>
                  <td data-label="Status"><span class="pv-status" :class="`is-${l.status}`">{{ FORM_STATUS_LABELS[l.status] ?? l.status }}</span></td>
                  <td class="num tabular" data-label="People">{{ n(l.people) }}</td>
                  <td class="num pv-muted" data-label="Made" :title="new Date(l.createdAt).toISOString()">{{ ago(l.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <p class="pv-period lp-foot">
        <a href="/app/admin/lists">All lists</a> · The funnel follows lists made in the period; “{{ pulse.funnelSize }}+ people” counts those with that many on
        them now. A list’s cap depends on whether it’s confirmed and in an account, as the sign-up route enforces it.
      </p>
    </div>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped src="./pulse.css"></style>
<style scoped>
.lp-tiles {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.lp-tables {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--s-6);
  align-items: start;
}
.lp-foot {
  margin-top: 0;
}
@media (max-width: 900px) {
  .lp-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .lp-tables {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
