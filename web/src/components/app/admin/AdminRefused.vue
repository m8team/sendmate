<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { AdminRefusedDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';

/**
 * Submissions sendm8 refused in the last 14 days, by error code and day, browser and script apart: where
 * setup mistakes show up (a site missing from a form's allowed list, a throwaway owner address).
 */
const refused = ref<AdminRefusedDto | null>(null);
const loadError = ref('');

async function load() {
  loadError.value = '';
  try {
    refused.value = await api.adminRefused();
  } catch (err) {
    loadError.value = friendlyError(err);
  }
}

/** `2026-12-20` → `20 Dec`, for the column headings. */
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const cell = (value: number, cap: number) => (value >= cap ? `${cap}+` : value ? String(value) : '');

onMounted(load);
</script>

<template>
  <section class="office-section" aria-labelledby="office-refused">
    <div class="office-bar">
      <h2 id="office-refused" class="office-title">Refused form submissions · 14 days</h2>
      <button type="button" class="btn btn-ghost btn-xs" @click="load"><Icon name="refresh" :size="14" /> Refresh</button>
    </div>

    <p v-if="loadError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ loadError }}</p>
    <div v-else-if="!refused" class="skel" style="height: 7rem" aria-hidden="true"></div>
    <p v-else-if="!refused.rows.length" class="office-empty">Nothing refused in the last 14 days.</p>
    <div v-else class="table-wrap">
      <table class="table refused-table">
        <caption class="sr-only">Refused submissions per error code and UTC day, from browsers and from scripts</caption>
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">From</th>
            <th v-for="day in refused.days" :key="day" scope="col" class="num">{{ dayLabel(day) }}</th>
            <th scope="col" class="num">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in refused.rows" :key="`${row.code}:${row.kind}`">
            <th scope="row" class="mono refused-code">{{ row.code }}</th>
            <td>{{ row.kind }}</td>
            <td v-for="(value, i) in row.counts" :key="refused.days[i]" class="num tabular">{{ cell(value, refused.cap) }}</td>
            <td class="num tabular refused-total">{{ row.total }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="refused" class="refused-note">
      Only requests that got past the rate limiter count, and each count stops at {{ refused.cap }} a day (shown as {{ refused.cap }}+). Rate limits,
      Tor, blocked senders and sites, and the caps on new endpoints aren’t counted here. “Script” means no browser user agent or no page address.
      Forms only: sign-ups a list refuses aren’t counted.
    </p>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
.refused-table th,
.refused-table td {
  white-space: nowrap;
}
.refused-code {
  font-weight: 500;
  text-align: left;
}
.refused-total {
  font-weight: 600;
}
.refused-note {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
</style>
