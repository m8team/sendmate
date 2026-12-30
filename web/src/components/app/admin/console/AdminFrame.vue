<script setup lang="ts">
/**
 * The frame every admin console page sits in: checks the visitor is an admin, then shows the page
 * title, the console's own navigation, and a banner while new no-account forms are switched off, paused
 * by the hourly cap, or load shedding is on, so nobody forgets any of them is running. Every API call behind it 404s for non-admins.
 */
import { nextTick, onMounted, ref, watch } from 'vue';
import { ADMIN_NEW_FORMS_LAST_HOUR, type MeDto } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { friendlyError } from '../../../../lib/api/errors';
import { guardSession } from '../../../../lib/api/session';
import { capLevel, since, utcClock } from './consoleRules';
import { loadNow, now, nowError, switchState } from './nowStore';

export type ConsolePage = 'overview' | 'live' | 'forms' | 'lists' | 'users' | 'blocks' | 'reports' | 'errors';

/** `page` can be left out while it isn't known yet (a form's or list's page, before it loads): no tab is marked. */
const props = defineProps<{ page?: ConsolePage; title: string; sub?: string }>();

const state = ref<'loading' | 'ready' | 'forbidden' | 'error'>('loading');
const error = ref('');
const me = ref<MeDto | null>(null);
const nav = ref<HTMLElement | null>(null);

const NAV: { key: ConsolePage; label: string; href: string }[] = [
  { key: 'overview', label: 'Overview', href: '/app/admin' },
  { key: 'live', label: 'Live', href: '/app/admin/live' },
  { key: 'forms', label: 'Forms', href: '/app/admin/forms' },
  { key: 'lists', label: 'Lists', href: '/app/admin/lists' },
  { key: 'users', label: 'Users', href: '/app/admin/users' },
  { key: 'blocks', label: 'Blocks', href: '/app/admin/blocks' },
  { key: 'reports', label: 'Reports', href: '/app/admin/reports' },
  { key: 'errors', label: 'Errors', href: '/app/admin/errors' },
];
const count = (key: ConsolePage) => (key === 'reports' ? now.value?.openReports : key === 'errors' ? now.value?.openErrors : 0) ?? 0;

/** Where the tabs still scroll sideways (a narrow window, wider than a phone), bring the current one into view. */
async function showCurrentTab() {
  await nextTick();
  const current = nav.value?.querySelector<HTMLElement>('[aria-current="page"]');
  if (nav.value && current) nav.value.scrollLeft = current.offsetLeft - (nav.value.clientWidth - current.offsetWidth) / 2;
}
// The report and error counts widen their tabs when they arrive, so the current tab is placed again.
watch(() => [now.value?.openReports, now.value?.openErrors, props.page], showCurrentTab);

onMounted(async () => {
  await showCurrentTab();
  try {
    me.value = await guardSession();
    if (!me.value) return;
    if (!me.value.isAdmin) {
      state.value = 'forbidden';
      return;
    }
    state.value = 'ready';
    void loadNow();
  } catch (err) {
    error.value = friendlyError(err);
    state.value = 'error';
  }
});
</script>

<template>
  <div class="console">
    <header class="app-head console-head">
      <div>
        <h1 class="app-title" :class="{ 'is-address': title.includes('@') }">{{ title }}</h1>
        <p v-if="sub" class="app-sub">{{ sub }}</p>
      </div>
      <slot name="actions" />
    </header>

    <nav ref="nav" class="console-nav" aria-label="Admin">
      <a v-for="item in NAV" :key="item.key" :href="item.href" class="console-tab" :aria-current="item.key === page ? 'page' : undefined">
        {{ item.label }}<span v-if="count(item.key)" class="console-count" :aria-label="`${count(item.key)} open`">{{ count(item.key) }}</span>
      </a>
    </nav>

    <div v-if="switchState === 'unknown'" class="notice notice-signal console-banner" role="alert">
      <span class="notice-icon"><Icon name="alert" :size="20" /></span>
      <p class="notice-title">Couldn’t read the emergency switch</p>
      <div class="notice-body">
        <p>
          The console couldn’t load its latest reading<template v-if="nowError"> ({{ nowError }})</template>, so it can’t say whether new no-account forms are
          on or off.
        </p>
        <button type="button" class="btn btn-outline btn-xs" @click="loadNow(true)"><Icon name="refresh" :size="14" /> Try again</button>
      </div>
    </div>
    <div v-else-if="switchState === 'off' && now?.pause" class="notice notice-signal console-banner" role="status">
      <span class="notice-icon"><Icon name="pause" :size="20" /></span>
      <p class="notice-title">New no-account forms and lists are switched off</p>
      <div class="notice-body">
        <p>
          Switched off {{ since(now.pause.since, now.at) }}<template v-if="now.pause.by"> by {{ now.pause.by }}</template><template v-if="now.pause.reason">: “{{ now.pause.reason }}”</template>.
          Existing forms and account forms still work. <a href="/app/admin/live#switch">Turn it back on</a>
        </p>
      </div>
    </div>
    <div v-if="now?.shedding" class="notice notice-warn console-banner" role="status">
      <span class="notice-icon"><Icon name="alert" :size="20" /></span>
      <p class="notice-title">Load shedding is on</p>
      <div class="notice-body"><p>D1 is near its limits, so spam isn’t stored and new email endpoints are refused until the UTC day ends.</p></div>
    </div>
    <div v-if="now && capLevel(now.hourlyCap) === 'paused'" class="notice notice-signal console-banner" role="status">
      <span class="notice-icon"><Icon name="pause" :size="20" /></span>
      <p class="notice-title">New no-account forms and lists are paused until {{ utcClock(now.hourlyCap.pausedUntil ?? now.hourlyCap.hourStart + 3_600_000) }}</p>
      <div class="notice-body">
        <p>
          {{ now.hourlyCap.opened }} opened this hour, the most allowed. New ones resume by themselves at the next hour; existing forms and account forms
          still work. <a :href="ADMIN_NEW_FORMS_LAST_HOUR">See this hour’s new forms and lists</a>
        </p>
      </div>
    </div>

    <div v-if="state === 'loading'" class="console-skel" aria-busy="true">
      <span v-for="n in 3" :key="n" class="skel" style="height: 6rem"></span>
    </div>
    <div v-else-if="state === 'forbidden'" class="notice console-banner" role="note">
      <span class="notice-icon"><Icon name="lock" :size="20" /></span>
      <p class="notice-title">Staff only</p>
      <div class="notice-body">
        <p>This page is for sendm8 admins. <a href="/app">Back to your forms</a>.</p>
      </div>
    </div>
    <div v-else-if="state === 'error'" class="notice notice-signal console-banner" role="alert">
      <span class="notice-icon"><Icon name="alert" :size="20" /></span>
      <p class="notice-title">Couldn’t open the admin page</p>
      <div class="notice-body"><p>{{ error }}</p></div>
    </div>
    <slot v-else :me="me!" />
  </div>
</template>

<style scoped>
/* What the charts draw with: ink first, tomato for the one series to watch, grey for a second kind. */
.console {
  --series-1: var(--fg);
  --series-2: var(--signal);
  --series-3: var(--line-strong);
  --chart-grid: var(--line);
  --chart-axis: var(--line-strong);
}
.console-head {
  margin-bottom: var(--s-3);
}
/* One row of tabs, scrolling sideways if the window is a little too narrow; on a phone, two rows of four (below). */
.console-nav {
  position: sticky;
  top: var(--app-topbar-h);
  z-index: 2;
  display: flex;
  gap: var(--s-1);
  margin: 0 calc(var(--app-gutter) * -1) var(--s-5);
  padding: 0;
  padding-inline-start: calc(var(--app-gutter) - 0.75rem);
  overflow-x: auto;
  scrollbar-width: none;
  background: var(--bg);
  border-bottom: 1px solid var(--line);
}
/* A scrolling row drops its end padding, so a spacer keeps the last tab clear of the screen's edge. */
.console-nav::after {
  content: '';
  flex: 0 0 calc(var(--app-gutter) - var(--s-1));
}
.console-nav::-webkit-scrollbar {
  display: none;
}
.console-tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  padding: 0.3rem 0.75rem;
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--fg-muted);
  text-decoration: none;
}
.console-tab:focus-visible {
  outline-offset: -2px;
}
.console-tab:hover {
  color: var(--fg);
}
.console-tab[aria-current='page'] {
  box-shadow: inset 0 -2px 0 var(--fg);
  color: var(--fg);
  font-weight: 600;
}
.console-count {
  min-width: 1.25rem;
  padding: 0 0.3rem;
  border-radius: var(--r-1);
  background: var(--signal);
  color: var(--on-signal);
  font-size: var(--fs-2xs);
  font-weight: 600;
  text-align: center;
}
/* Eight tabs don't fit a phone's width, and a row that scrolls hides half of them: two rows of four instead. */
@media (max-width: 560px) {
  .console-nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding-inline: var(--app-gutter);
    overflow: visible;
  }
  .console-nav::after {
    content: none;
  }
  .console-tab {
    justify-content: center;
    min-width: 0;
    padding-inline: 0.25rem;
  }
}
@media (max-width: 360px) {
  .console-tab {
    gap: 0.25rem;
    padding-inline: 0;
    font-size: var(--fs-2xs);
  }
}
.console-banner {
  margin-bottom: var(--s-4);
}
.console-skel {
  display: grid;
  gap: var(--s-3);
}
/* On a phone every control is tall enough for a thumb. */
@media (max-width: 720px) {
  .app-title.is-address {
    font-size: 1.25rem;
  }
  .console :deep(:is(.btn, .select, .input, .pv-range-btn)) {
    min-height: 2.75rem;
  }
  .console :deep(.icon-btn) {
    width: 2.75rem;
    height: 2.75rem;
  }
  .console :deep(summary) {
    padding-block: var(--s-3);
  }
}
</style>
