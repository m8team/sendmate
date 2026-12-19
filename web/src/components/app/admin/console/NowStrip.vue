<script setup lang="ts">
/**
 * "Is something wrong right now?": a row of stat tiles, each with the last hour and the last 24 hours
 * against their usual level (the 7 days before). A spike is marked with an icon and the word, never
 * colour alone, and links to the live page for that window.
 */
import { computed, onMounted, ref } from 'vue';
import Icon from '../../../ui/Icon.vue';
import { friendlyError } from '../../../../lib/api/errors';
import { metricLevels, usual, type Level } from './consoleRules';
import { loadNow, now } from './nowStore';

const error = ref('');
const loading = ref(false);
const LIVE: Record<string, string> = {
  forms: '/app/admin/live?view=forms',
  formsNoAccount: '/app/admin/live?view=forms&account=no',
  submissions: '/app/admin/live',
  spam: '/app/admin/live?status=spam',
  confirmations: '/app/admin/live?view=forms&account=no',
  emails: '/app/admin/live?view=forms',
};

const tiles = computed(() => (now.value?.metrics ?? []).map((m) => ({ ...m, levels: metricLevels(m) })));
const worst = (a: Level, b: Level) => (a === 'spike' || b === 'spike' ? 'spike' : a === 'high' || b === 'high' ? 'high' : 'normal');
const anySpike = computed(() => tiles.value.some((t) => worst(t.levels.hour, t.levels.day) === 'spike'));
const n = (v: number) => v.toLocaleString('en-GB');

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    await loadNow(true);
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    loading.value = false;
  }
}
onMounted(() => void loadNow());
</script>

<template>
  <section class="office-section ns" aria-labelledby="ns-title">
    <div class="office-bar">
      <h2 id="ns-title" class="office-title">
        Right now
        <span v-if="now" class="tag" :class="anySpike ? 'tag-signal' : 'tag-ok'">
          <Icon :name="anySpike ? 'alert' : 'check'" :size="12" /> {{ anySpike ? 'Something’s spiking' : 'Looks normal' }}
        </span>
      </h2>
      <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="loading ? 'true' : undefined" @click="refresh"><Icon name="refresh" :size="14" /> Refresh</button>
    </div>
    <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="!now" class="skel" style="height: 9rem" aria-hidden="true"></div>
    <ul v-else role="list" class="ns-tiles" :class="{ 'is-loading': loading }">
      <li v-for="t in tiles" :key="t.key" class="ns-tile" :class="`is-${worst(t.levels.hour, t.levels.day)}`">
        <a :href="LIVE[t.key]" class="ns-link">
          <span class="ns-label">{{ t.label }}</span>
          <span v-if="t.hour !== null" class="ns-line">
            <span class="ns-value tabular">{{ n(t.hour) }}</span>
            <span class="ns-when">last hour · {{ usual(t.hourNormal) }}</span>
            <span v-if="t.levels.hour === 'spike'" class="ns-flag"><Icon name="alert" :size="12" /> Spike</span>
            <span v-else-if="t.levels.hour === 'high'" class="ns-flag is-high">High</span>
          </span>
          <span class="ns-line">
            <span class="ns-value ns-value-sm tabular">{{ n(t.day) }}</span>
            <span class="ns-when">{{ t.dayLabel ?? 'last 24h' }} · {{ usual(t.dayNormal) }}</span>
            <span v-if="t.levels.day === 'spike'" class="ns-flag"><Icon name="alert" :size="12" /> Spike</span>
            <span v-else-if="t.levels.day === 'high'" class="ns-flag is-high">High</span>
          </span>
        </a>
      </li>
    </ul>
    <p v-if="now" class="ns-foot">
      Usual = daily or hourly average over the 7 days before the last 24 hours. Confirmation emails count addresses sent one, so repeats
      are a floor. System emails are counted per UTC day only.
    </p>
  </section>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped>
.office-title {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
}
.ns-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
  transition: opacity 0.15s;
}
.ns-tiles.is-loading {
  opacity: 0.55;
}
.ns-tile {
  min-width: 0;
  border-inline-start: 1px solid var(--line);
  border-top: 1px solid var(--line);
  margin: -1px 0 0 -1px;
}
.ns-tile.is-spike {
  background: var(--signal-wash);
}
.ns-tile.is-high {
  background: var(--warn-wash);
}
.ns-link {
  display: grid;
  gap: 0.25rem;
  height: 100%;
  padding: var(--s-3) var(--s-4);
  color: inherit;
  text-decoration: none;
}
.ns-link:hover {
  background: var(--bg-sunk);
}
.ns-label {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.ns-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.1rem 0.5rem;
}
.ns-value {
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
}
.ns-value-sm {
  font-size: var(--fs-md);
}
.ns-when {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.ns-flag {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  font-size: var(--fs-2xs);
  font-weight: 600;
  color: var(--signal-text);
}
.ns-flag.is-high {
  color: var(--warn);
}
.ns-foot {
  margin-top: var(--s-2);
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
@media (max-width: 900px) {
  .ns-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 420px) {
  .ns-link {
    padding: var(--s-3);
  }
}
</style>
