<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { AdminRefusedDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';

/**
 * Submissions sendm8 refused in the last 14 days, by error code and day, browser and script apart: where
 * setup mistakes show up (a site missing from a form's allowed list, a throwaway owner address). Then the
 * same by form, to see whose messages are being lost.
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
const formLink = (id: string) => `/app/admin/form?id=${encodeURIComponent(id)}`;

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

    <template v-if="refused">
      <h3 class="label refused-sub">By form</h3>
      <p v-if="!refused.forms.length" class="office-empty">No form has had a message refused since these counts began.</p>
      <div v-else class="table-wrap">
        <table class="table office-stack">
          <caption class="sr-only">Forms with the most refused submissions in the last 14 days, by error code, from browsers and from scripts</caption>
          <thead>
            <tr>
              <th scope="col">Form</th>
              <th scope="col">Code</th>
              <th scope="col">From</th>
              <th scope="col">Last</th>
              <th scope="col" class="num">Today</th>
              <th scope="col" class="num">14 days</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in refused.forms" :key="`${row.formId}:${row.code}:${row.kind}`">
              <th scope="row" class="refused-form">
                <a class="mono" :href="formLink(row.formId)">{{ row.owner ?? row.name }}</a>
                <span class="mono refused-id">{{ row.formId }}{{ row.hasAccount ? '' : ' · no account' }}</span>
              </th>
              <td class="mono" data-label="Code">{{ row.code }}</td>
              <td data-label="From">{{ row.kind }}</td>
              <td data-label="Last">{{ dayLabel(row.lastDay) }}</td>
              <td class="num tabular" data-label="Today">{{ cell(row.today, refused.formCap) || 0 }}</td>
              <td class="num tabular refused-total" data-label="14 days">{{ row.total }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="refused-note">
        Up to 50 rows, most refused first. Each form’s count stops at {{ refused.formCap }} a day per code. Test submissions that are refused count too.
      </p>
    </template>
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
.refused-sub {
  margin: var(--s-5) 0 var(--s-2);
}
.refused-form {
  font-weight: 500;
  text-align: left;
  overflow-wrap: anywhere;
}
.refused-id {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--fg-muted);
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
