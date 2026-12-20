<script setup lang="ts">
/** A list's Notifications tab: its owner's daily summary email, on or off. The people on the list never get email. */
import { computed } from 'vue';
import { listSummaryMode } from './settingsHelpers';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

const { current, draft, budget } = useFormSettings();
const { digestAt } = budget;

const on = computed({
  get: () => draft.notify !== 'off',
  set: (value: boolean) => (draft.notify = listSummaryMode(value, current.value.notify)),
});
</script>

<template>
  <section id="fs-panel-notifications" role="tabpanel" aria-labelledby="fs-tab-notifications" tabindex="0" class="panel">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.notifications.title }}</h2>
      <p class="muted">{{ t.lists.summary.sub }}</p>
    </header>

    <div class="row">
      <div class="row-text">
        <label class="row-title" for="fs-summary">{{ t.lists.summary.title }}</label>
        <p class="row-desc">{{ t.lists.summary.desc({ time: digestAt }) }}</p>
      </div>
      <div class="row-control switchrow">
        <input id="fs-summary" v-model="on" type="checkbox" class="switch" />
        <span>{{ on ? t.settings.spam.on : t.settings.spam.off }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped>
.switchrow {
  display: flex;
  align-items: center;
  gap: var(--s-3);
}
</style>
