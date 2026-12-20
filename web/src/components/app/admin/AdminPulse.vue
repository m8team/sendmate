<script setup lang="ts">
/**
 * Pulse: the overview at the top of the admin page. One range control scopes everything here:
 * stat tiles with trends, daily submissions and new forms, the new-form funnel, weekly active forms,
 * countries and languages, and who's just arrived. Lists are counted apart from forms throughout: a list
 * never gets a submission, so counted as a form it would look like one that never took off.
 */
import { computed, onMounted, ref } from 'vue';
import { PULSE_RANGES, type AdminPulseDto, type PulseRange } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { HEARD_FROM_LABELS } from '../../../lib/heardFrom';
import Columns from './charts/Columns.vue';
import Sparkline from './charts/Sparkline.vue';
import BarList from './charts/BarList.vue';
import { ago, countryName, funnelRows, languageName, longDay, shortDay, tiles } from './pulse';

const days = ref<PulseRange>(30);
const pulse = ref<AdminPulseDto | null>(null);
const loading = ref(false);
const loadError = ref('');

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    pulse.value = await api.adminPulse(days.value);
  } catch (err) {
    loadError.value = friendlyError(err);
  } finally {
    loading.value = false;
  }
}

function pick(range: PulseRange) {
  if (range === days.value) return;
  days.value = range;
  void load();
}

const tileList = computed(() => (pulse.value ? tiles(pulse.value) : []));

const submissionsChart = computed(() =>
  (pulse.value?.daily ?? []).map((d) => ({ key: d.day, label: shortDay(d.day), values: [d.delivered, d.spam] })),
);
const formsChart = computed(() =>
  (pulse.value?.daily ?? []).map((d) => ({ key: d.day, label: shortDay(d.day), values: [d.formsNoAccount, d.forms - d.formsNoAccount] })),
);
const weeklyChart = computed(() => (pulse.value?.weeklyActive ?? []).map((w) => ({ key: w.week, label: shortDay(w.week), values: [w.forms] })));

const funnel = computed(() => (pulse.value ? funnelRows(pulse.value.funnel) : []));
const countries = computed(() => (pulse.value?.countries ?? []).map((c) => ({ label: countryName(c.country), value: c.submissions })));
const languages = computed(() => (pulse.value?.languages ?? []).slice(0, 8).map((l) => ({ label: languageName(l.locale), value: l.forms })));

const heard = (source: string | null, detail: string | null) => {
  if (!source) return '';
  const label = HEARD_FROM_LABELS[source as keyof typeof HEARD_FROM_LABELS] ?? source;
  return detail ? `${label}: ${detail}` : label;
};
const STATUS: Record<string, string> = { active: 'Live', pending_confirmation: 'Unconfirmed', paused: 'Paused', disabled: 'Disabled' };

onMounted(load);
</script>

<template>
  <section class="office-section pulse" aria-labelledby="office-pulse">
    <div class="office-bar">
      <h2 id="office-pulse" class="office-title">Pulse</h2>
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
            @click="pick(r)"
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
        Last {{ pulse.days }} days against the {{ pulse.days }} before, UTC · all time: {{ pulse.allTime.accounts.toLocaleString('en-GB') }} accounts,
        {{ pulse.allTime.forms.toLocaleString('en-GB') }} forms, {{ pulse.allTime.submissions.toLocaleString('en-GB') }} delivered,
        {{ pulse.allTime.lists.toLocaleString('en-GB') }} lists with {{ pulse.allTime.people.toLocaleString('en-GB') }} people on them
      </p>

      <ul role="list" class="pv-tiles">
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
        <Columns
          title="Submissions per day"
          :series="[
            { name: 'Delivered', color: 'var(--series-1)' },
            { name: 'Spam', color: 'var(--series-2)' },
          ]"
          :rows="submissionsChart"
          :format="longDay"
        />
        <Columns
          title="New forms per day"
          :series="[
            { name: 'No account', color: 'var(--series-1)' },
            { name: 'Account', color: 'var(--series-3)' },
          ]"
          :rows="formsChart"
          :format="longDay"
        />
      </div>

      <div class="pv-three">
        <div class="pv-stack">
          <BarList title="New-form funnel" :rows="funnel" :max="pulse.funnel.created" empty="No forms made in this period." />
          <Columns
            title="Active forms per week"
            :series="[{ name: 'Forms with a delivered submission', color: 'var(--series-1)' }]"
            :rows="weeklyChart"
            :height="100"
            :format="(k: string) => `Week of ${longDay(k)}`"
          />
        </div>
        <BarList title="Countries" :rows="countries" empty="No submissions in this period." />
        <BarList title="Languages of new forms and lists" :rows="languages" empty="No forms or lists made in this period." />
      </div>

      <div class="pv-two">
        <div>
          <p class="pv-h">Newest accounts</p>
          <div class="table-wrap">
            <table class="table pv-table office-stack">
              <caption class="sr-only">The 12 newest accounts</caption>
              <thead>
                <tr>
                  <th scope="col">Who</th>
                  <th scope="col" class="num" title="Forms, then sign-up lists if any">Forms</th>
                  <th scope="col" class="num">Channels</th>
                  <th scope="col">Heard from</th>
                  <th scope="col" class="num">Joined</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in pulse.recentAccounts" :key="a.id">
                  <td class="pv-who">
                    <a class="pv-name" :href="`/app/admin/user?id=${encodeURIComponent(a.id)}`">{{ a.name }}</a>
                    <span class="mono pv-mail">{{ a.email }}</span>
                  </td>
                  <td class="num tabular" data-label="Forms">{{ a.forms }}<span v-if="a.lists" class="pv-muted"> · {{ a.lists }} list{{ a.lists === 1 ? '' : 's' }}</span></td>
                  <td class="num tabular" data-label="Channels">{{ a.channels }}</td>
                  <td class="pv-muted pv-clip" data-label="Heard from" :title="heard(a.heardFrom, a.heardFromDetail)">{{ heard(a.heardFrom, a.heardFromDetail) || '—' }}</td>
                  <td class="num pv-muted" data-label="Joined" :title="new Date(a.createdAt).toISOString()">{{ ago(a.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p class="pv-h">Newest forms and lists</p>
          <div class="table-wrap">
            <table class="table pv-table office-stack">
              <caption class="sr-only">The 12 newest forms and lists. For a list, the count is people on it, not submissions.</caption>
              <thead>
                <tr>
                  <th scope="col">Owner · site</th>
                  <th scope="col">Status</th>
                  <th scope="col" class="num" title="Submissions delivered, or people on a list">Subs</th>
                  <th scope="col" class="num">Made</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in pulse.recentForms" :key="f.id">
                  <td class="pv-who">
                    <a class="mono pv-mail" :href="`/app/admin/form?id=${encodeURIComponent(f.id)}`">{{ f.owner ?? '—' }}</a><span v-if="f.kind === 'list'" class="pv-tag pv-tag-list">list</span><span v-if="f.account" class="pv-tag">account</span>
                    <span class="pv-site">
                      {{ f.site ?? 'no public site yet' }}<template v-if="f.country"> · {{ f.country }}</template>
                      <template v-if="f.via"> · via {{ f.via }}</template>
                    </span>
                  </td>
                  <td data-label="Status">
                    <span class="pv-status" :class="`is-${f.status}`">{{ STATUS[f.status] ?? f.status }}</span>
                  </td>
                  <td v-if="f.kind === 'list'" class="num tabular" data-label="People" :title="`${f.people ?? 0} people on the list`">{{ (f.people ?? 0).toLocaleString('en-GB') }} {{ f.people === 1 ? 'person' : 'people' }}</td>
                  <td v-else class="num tabular" data-label="Subs">{{ f.submissions }}</td>
                  <td class="num pv-muted" data-label="Made" :title="new Date(f.createdAt).toISOString()">{{ ago(f.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
/* Chart colours: validated for colour-blind separation on the paper and ink surfaces (light and dark). */
.pulse {
  --series-1: #257de0;
  --series-2: #f47230;
  --series-3: #00b894;
  --chart-grid: color-mix(in srgb, var(--fg) 9%, transparent);
  --chart-axis: color-mix(in srgb, var(--fg) 28%, transparent);
}
:global(:root[data-theme='dark']) .pulse {
  --series-1: #338ced;
  --series-2: #e76624;
  --series-3: #00a888;
}
.pv-controls {
  display: flex;
  align-items: center;
  gap: var(--s-2);
}
.pv-range {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: var(--r-2);
}
.pv-range-btn {
  padding: 0.2rem 0.6rem;
  border: 0;
  border-radius: calc(var(--r-2) - 2px);
  background: none;
  color: var(--fg-muted);
  font-size: var(--fs-xs);
  cursor: pointer;
}
.pv-range-btn.is-on {
  background: var(--fg);
  color: var(--bg);
  font-weight: 600;
}
.pv-body {
  display: grid;
  gap: var(--s-5);
  transition: opacity 0.15s;
}
.pv-body.is-loading {
  opacity: 0.55;
}
.pv-period {
  margin-top: calc(var(--s-3) * -1);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.pv-tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
.pv-tile {
  display: grid;
  align-content: start;
  gap: 0.2rem;
  padding: var(--s-3) var(--s-4);
  min-width: 0;
  border-inline-start: 1px solid var(--line);
  border-top: 1px solid var(--line);
  margin: -1px 0 0 -1px;
}
.pv-label {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.pv-value {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.2rem 0.5rem;
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
}
.pv-delta {
  font-size: var(--fs-xs);
  font-weight: 600;
}
.pv-delta.is-good {
  color: var(--ok);
}
.pv-delta.is-bad {
  color: var(--signal-text);
}
.pv-sub {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.pv-spark {
  margin-top: var(--s-2);
}
.pv-charts,
.pv-two {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--s-6);
}
.pv-three {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--s-6);
  align-items: start;
}
.pv-stack {
  display: grid;
  gap: var(--s-5);
}
.pv-h {
  font-size: var(--fs-sm);
  font-weight: 600;
  margin-bottom: var(--s-3);
}
.pv-table {
  font-size: var(--fs-xs);
}
.pv-table td,
.pv-table th {
  padding-block: 0.4rem;
}
.pv-who {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
  max-width: 18rem;
}
.pv-name {
  font-weight: 600;
}
/* Addresses wrap rather than clip: in an incident the full address is what's needed. */
.pv-mail {
  overflow-wrap: anywhere;
}
.pv-site {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pv-site,
.pv-muted {
  color: var(--fg-muted);
}
.pv-clip {
  max-width: 9rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pv-tag {
  justify-self: start;
  padding: 0 0.3rem;
  border: 1px solid var(--line);
  border-radius: 3px;
  font-family: var(--font-text);
  font-size: 0.625rem;
  color: var(--fg-muted);
}
.pv-tag-list {
  border-color: var(--fg);
  color: var(--fg);
  font-weight: 600;
}
.pv-status {
  white-space: nowrap;
}
.pv-status.is-pending_confirmation {
  color: var(--warn);
}
.pv-status.is-disabled {
  color: var(--signal-text);
}
@media (max-width: 640px) {
  .pv-table td.pv-who {
    display: grid;
    max-width: none;
  }
  .pv-site {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
@media (max-width: 1100px) {
  .pv-three {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}
@media (max-width: 900px) {
  .pv-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pv-charts,
  .pv-two,
  .pv-three {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
