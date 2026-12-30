<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { AdminUsageDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { meterPct, usageTiles } from './adminRules';
import { formLink } from './console/consoleRules';

/** 01 Usage today: headroom against the free tiers, and the busiest forms and lists, apart. */
const usage = ref<AdminUsageDto | null>(null);
const usageError = ref('');

async function loadUsage() {
  usageError.value = '';
  try {
    usage.value = await api.adminUsage();
  } catch (err) {
    usageError.value = friendlyError(err);
  }
}

const tiles = computed(() => (usage.value ? usageTiles(usage.value) : []));

onMounted(loadUsage);
</script>

<template>
  <section class="office-section" aria-labelledby="office-usage">
    <div class="office-bar">
      <h2 id="office-usage" class="office-title">Usage today</h2>
      <button type="button" class="btn btn-ghost btn-xs" @click="loadUsage"><Icon name="refresh" :size="14" /> Refresh</button>
    </div>
    <p v-if="usageError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ usageError }}</p>
    <div v-else-if="!usage" class="office-grid" aria-hidden="true">
      <span v-for="n in 6" :key="n" class="skel" style="height: 7rem"></span>
    </div>
    <template v-else>
      <div class="office-tiles">
        <div v-for="t in tiles" :key="t.key" class="office-tile">
          <p class="label office-tile-label">{{ t.label }}</p>
          <p class="office-num">
            {{ t.value }}<span v-if="t.of" class="office-of">{{ t.of }}</span>
          </p>
          <span
            v-if="t.pct !== null"
            class="meter"
            :class="{ 'is-high': t.pct >= 70 }"
            :style="{ '--pct': `${meterPct(t.pct)}%` }"
            role="img"
            :aria-label="`${t.pct}% used`"
          ></span>
          <p class="office-note">{{ t.note }}</p>
        </div>
      </div>

      <div class="usage-tops">
        <div class="table-wrap office-table">
          <table class="table office-stack">
            <caption class="label">Busiest forms today</caption>
            <thead>
              <tr>
                <th scope="col">Form id</th>
                <th scope="col" class="num">Submissions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in usage.topForms" :key="f.formId">
                <td class="mono office-value"><a :href="formLink(f.formId)">{{ f.formId }}</a></td>
                <td class="num tabular" data-label="Submissions">{{ f.submissions.toLocaleString('en-GB') }}</td>
              </tr>
              <tr v-if="!usage.topForms.length">
                <td colspan="2" class="muted">No submissions yet today.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="table-wrap office-table">
          <table class="table office-stack">
            <caption class="label">Busiest lists today</caption>
            <thead>
              <tr>
                <th scope="col">List id</th>
                <th scope="col" class="num">Sign-ups</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in usage.topLists" :key="l.listId">
                <td class="mono office-value"><a :href="formLink(l.listId)">{{ l.listId }}</a></td>
                <td class="num tabular" data-label="Sign-ups">{{ l.signUps.toLocaleString('en-GB') }}</td>
              </tr>
              <tr v-if="!usage.topLists.length">
                <td colspan="2" class="muted">No sign-ups yet today.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
/* Three tiles a row, two on a narrow screen. Each tile draws its own top and start borders and the grid is
   pulled up and in by one pixel, so the borders between tiles come out single at any column count. */
.office-grid,
.office-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.office-grid {
  gap: var(--s-3);
}
.office-tiles {
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
.office-tile {
  display: grid;
  align-content: start;
  gap: 0.4rem;
  padding: var(--s-4);
  min-width: 0;
  border-inline-start: 1px solid var(--line);
  border-top: 1px solid var(--line);
  margin: -1px 0 0 -1px;
}
.office-tile-label {
  color: var(--fg-muted);
}
.office-num {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: var(--track-title);
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.office-of {
  margin-inline-start: 0.1em;
  font-size: var(--fs-xs);
  font-weight: 400;
  letter-spacing: 0;
  color: var(--fg-muted);
}
.office-note {
  overflow-wrap: anywhere;
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.usage-tops {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--s-6);
}
@media (max-width: 900px) {
  .office-tiles,
  .office-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .usage-tops {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
}
</style>
