<script setup lang="ts">
/**
 * "Is something wrong right now?": a row of stat tiles, each with the last hour and the last 24 hours
 * against their usual level (the 7 days before). A spike is marked with an icon and the word, never
 * colour alone, and links to the live page for that window.
 */
import { computed, onMounted } from 'vue';
import Icon from '../../../ui/Icon.vue';
import { ADMIN_NEW_FORMS_LAST_HOUR } from '@sendm8/shared';
import { capLevel, metricLevels, usual, utcClock, type Level } from './consoleRules';
import { loadNow, now, nowError, nowStatus } from './nowStore';

const loading = computed(() => nowStatus.value === 'loading');
const LIVE: Record<string, string> = {
  forms: '/app/admin/live?view=forms&kind=form',
  formsNoAccount: '/app/admin/live?view=forms&kind=form&account=no',
  lists: '/app/admin/live?view=forms&kind=list',
  listsNoAccount: '/app/admin/live?view=forms&kind=list&account=no',
  submissions: '/app/admin/live',
  spam: '/app/admin/live?status=spam',
  signUps: '/app/admin/live?view=signups',
  confirmations: '/app/admin/live?view=forms&account=no',
  emails: '/app/admin/live?view=forms',
};

const tiles = computed(() => (now.value?.metrics ?? []).map((m) => ({ ...m, levels: metricLevels(m) })));
const worst = (a: Level, b: Level) => (a === 'spike' || b === 'spike' ? 'spike' : a === 'high' || b === 'high' ? 'high' : 'normal');
const anySpike = computed(() => tiles.value.some((t) => worst(t.levels.hour, t.levels.day) === 'spike'));
const n = (v: number) => v.toLocaleString('en-GB');
const cap = computed(() => now.value?.hourlyCap ?? null);
const capState = computed(() => (cap.value ? capLevel(cap.value) : 'normal'));
const capShare = computed(() => (cap.value ? Math.min(1, cap.value.opened / Math.max(1, cap.value.cap)) : 0));

const refresh = () => loadNow(true);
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
    <p v-if="nowError" class="field-error" role="alert">
      <Icon name="alert" :size="14" /> Couldn’t load the latest reading ({{ nowError }}).<template v-if="now"> Showing the one from {{ utcClock(now.at) }}.</template>
      <button type="button" class="btn btn-ghost btn-xs" @click="refresh">Try again</button>
    </p>
    <div v-if="!now && !nowError" class="skel" style="height: 9rem" aria-hidden="true"></div>
    <template v-else-if="!now"></template>
    <template v-else>
    <div v-if="cap" class="ns-cap" :class="`is-${capState}`">
      <a :href="ADMIN_NEW_FORMS_LAST_HOUR" class="ns-cap-link">
        <span class="ns-label">New no-account forms and lists this hour ({{ utcClock(cap.hourStart) }} to {{ utcClock(cap.hourStart + 3_600_000) }}): one cap for both, so it isn’t split</span>
        <span class="ns-line">
          <span class="ns-value tabular">{{ n(cap.opened) }} of {{ n(cap.cap) }}</span>
          <span v-if="capState === 'paused'" class="ns-flag"><Icon name="pause" :size="12" /> Paused until {{ utcClock(cap.pausedUntil ?? cap.hourStart + 3_600_000) }}</span>
          <span v-else-if="capState === 'warn'" class="ns-flag is-high"><Icon name="alert" :size="12" /> Past half: ops were warned</span>
          <span v-else class="ns-when">pauses at {{ n(cap.cap) }}, warns at {{ n(cap.warnAt) }}</span>
        </span>
        <span class="ns-meter" role="img" :aria-label="`${cap.opened} of ${cap.cap} used`">
          <span class="ns-meter-fill" :style="{ inlineSize: `${capShare * 100}%` }"></span>
          <span class="ns-meter-half" aria-hidden="true"></span>
        </span>
      </a>
      <div v-if="now.confirmInboxes.length" class="ns-inboxes">
        <p class="ns-label">Confirmation emails today (UTC), busiest inboxes · cap {{ now.confirmInboxCap }} each</p>
        <ul role="list">
          <li v-for="i in now.confirmInboxes" :key="i.inbox">
            <a class="mono ns-inbox" :href="`/app/admin/live?view=forms&window=24h&owner=${encodeURIComponent(i.inbox)}`">{{ i.inbox }}</a>
            <span class="tabular" :class="{ 'ns-at-cap': i.sent >= now.confirmInboxCap }">{{ i.sent }} of {{ now.confirmInboxCap }}<template v-if="i.sent >= now.confirmInboxCap"> · at cap</template></span>
          </li>
        </ul>
      </div>
    </div>
    <ul role="list" class="ns-tiles" :class="{ 'is-loading': loading }">
      <li v-for="t in tiles" :key="t.key" class="ns-tile" :class="`is-${worst(t.levels.hour, t.levels.day)}`">
        <a :href="LIVE[t.key]" class="ns-link">
          <span class="ns-label">{{ t.label }}</span>
          <span v-if="t.hour !== null" class="ns-line">
            <span class="ns-value tabular">{{ n(t.hour) }}</span>
            <span class="ns-when">last hour · {{ usual(t.hourNormal, 'an hour') }}</span>
            <span v-if="t.levels.hour === 'spike'" class="ns-flag"><Icon name="alert" :size="12" /> Spike</span>
            <span v-else-if="t.levels.hour === 'high'" class="ns-flag is-high">High</span>
          </span>
          <span class="ns-line">
            <span class="ns-value ns-value-sm tabular">{{ n(t.day) }}</span>
            <span class="ns-when">{{ t.dayLabel ?? 'last 24h' }} · {{ usual(t.dayNormal, t.key === 'emails' ? 'in a whole day' : 'a day') }}</span>
            <span v-if="t.levels.day === 'spike'" class="ns-flag"><Icon name="alert" :size="12" /> Spike</span>
            <span v-else-if="t.levels.day === 'high'" class="ns-flag is-high">High</span>
          </span>
        </a>
      </li>
    </ul>
    </template>
    <p v-if="now" class="ns-foot">
      “Usually” is the average hour or day in the 7 days before the last 24 hours. New forms and new lists are counted apart; the hourly cap
      above counts both together, as sendm8 enforces it. Addresses sent a confirmation counts each address
      once, at its latest send, so it’s a floor on emails sent. System emails are only counted per UTC day, so today so far is set against a
      whole day.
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
/* A tile left alone on the last row takes the whole row, so the grid has no empty cells. */
.ns-tile:last-child:nth-child(3n + 1) {
  grid-column: 1 / -1;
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
.ns-cap {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  margin-bottom: var(--s-3);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
.ns-cap.is-warn {
  background: var(--warn-wash);
}
.ns-cap.is-paused {
  background: var(--signal-wash);
}
.ns-cap-link {
  display: grid;
  gap: 0.35rem;
  padding: var(--s-3) var(--s-4);
  color: inherit;
  text-decoration: none;
}
.ns-cap-link:hover {
  background: var(--bg-sunk);
}
.ns-meter {
  position: relative;
  display: block;
  block-size: 0.5rem;
  border-radius: 999px;
  background: var(--bg-sunk);
  box-shadow: inset 0 0 0 1px var(--line);
  overflow: hidden;
}
.ns-meter-fill {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  background: #257de0;
  border-radius: 999px;
}
:global([data-theme='dark']) .ns-meter-fill {
  background: #338ced;
}
.is-warn .ns-meter-fill {
  background: var(--warn);
}
.is-paused .ns-meter-fill {
  background: var(--signal-text);
}
.ns-meter-half {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 50%;
  inline-size: 2px;
  background: var(--fg-muted);
}
.ns-inboxes {
  padding: var(--s-3) var(--s-4);
  border-inline-start: 1px solid var(--line);
  min-width: 0;
}
.ns-inboxes ul {
  display: grid;
  gap: 0.2rem;
  margin-top: 0.35rem;
  font-size: var(--fs-xs);
}
.ns-inboxes li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--s-2);
}
.ns-inbox {
  overflow-wrap: anywhere;
  min-width: 0;
}
.ns-at-cap {
  font-weight: 600;
  color: var(--signal-text);
}
.ns-foot {
  margin-top: var(--s-2);
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
@media (max-width: 700px) {
  .ns-cap {
    grid-template-columns: minmax(0, 1fr);
  }
  .ns-inboxes {
    border-inline-start: 0;
    border-top: 1px solid var(--line);
  }
}
@media (max-width: 900px) {
  .ns-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ns-tile:last-child:nth-child(3n + 1) {
    grid-column: auto;
  }
  .ns-tile:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
}
@media (max-width: 420px) {
  .ns-link {
    padding: var(--s-3);
  }
}
</style>
