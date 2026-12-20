<script setup lang="ts">
/**
 * Pulse: the overview at the top of the admin page. One range control scopes everything here:
 * stat tiles with trends, daily submissions and new forms, the new-form funnel, weekly active forms,
 * countries and languages, and who's just arrived. Lists are counted apart from forms throughout (a list
 * never gets a submission, so counted as a form it would look like one that never took off), and have their
 * own section below (AdminListsPulse), on the same period.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { PULSE_RANGES, type AdminPulseDto, type PulseRange } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { HEARD_FROM_LABELS } from '../../../lib/heardFrom';
import Columns from './charts/Columns.vue';
import Sparkline from './charts/Sparkline.vue';
import BarList from './charts/BarList.vue';
import { ago, countryName, funnelRows, languageName, longDay, shortDay, tiles } from './pulse';
import { pulseDays as days } from './pulseRange';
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
  days.value = range;
}
// The Lists section can change the period too.
watch(days, () => void load());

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
        {{ pulse.allTime.lists.toLocaleString('en-GB') }} lists with {{ pulse.allTime.people.toLocaleString('en-GB') }} people on them.
        Below the tiles, forms only: <a href="#office-lists">lists have their own section</a>.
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
        <BarList title="Languages of new forms" :rows="languages" empty="No forms made in this period." />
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
                  <th scope="col" class="num">Forms</th>
                  <th scope="col" class="num">Lists</th>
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
                  <td class="num tabular" data-label="Forms">{{ a.forms }}</td>
                  <td class="num tabular" data-label="Lists" :class="{ 'pv-muted': !a.lists }">{{ a.lists }}</td>
                  <td class="num tabular" data-label="Channels">{{ a.channels }}</td>
                  <td class="pv-muted pv-clip" data-label="Heard from" :title="heard(a.heardFrom, a.heardFromDetail)">{{ heard(a.heardFrom, a.heardFromDetail) || '—' }}</td>
                  <td class="num pv-muted" data-label="Joined" :title="new Date(a.createdAt).toISOString()">{{ ago(a.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p class="pv-h">Newest forms</p>
          <div class="table-wrap">
            <table class="table pv-table office-stack">
              <caption class="sr-only">The 12 newest forms. The newest lists are in the Lists section.</caption>
              <thead>
                <tr>
                  <th scope="col">Owner · site</th>
                  <th scope="col">Status</th>
                  <th scope="col" class="num" title="Submissions delivered">Subs</th>
                  <th scope="col" class="num">Made</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in pulse.recentForms" :key="f.id">
                  <td class="pv-who">
                    <a class="mono pv-mail" :href="`/app/admin/form?id=${encodeURIComponent(f.id)}`">{{ f.owner ?? '—' }}</a><span v-if="f.account" class="pv-tag">account</span>
                    <span class="pv-site">
                      {{ f.site ?? 'no public site yet' }}<template v-if="f.country"> · {{ f.country }}</template>
                      <template v-if="f.via"> · via {{ f.via }}</template>
                    </span>
                  </td>
                  <td data-label="Status">
                    <span class="pv-status" :class="`is-${f.status}`">{{ STATUS[f.status] ?? f.status }}</span>
                  </td>
                  <td class="num tabular" data-label="Subs">{{ f.submissions }}</td>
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
<style scoped src="./pulse.css"></style>
