<script setup lang="ts">
import { t } from '../../../i18n';
import NeedMore from '../shell/NeedMore.vue';
import { useEmailAccount } from './useEmailAccount';

/** Today's email count against the daily limit, or "no limit" with a healthy key of your own. */
const { loading, healthy, byok, used, limit, pct, digestAt } = useEmailAccount();
/** "No limit… from hello@…", split around the address so it can be set in bold. */
const [noLimitBefore, noLimitAfter = ''] = t.account.usage.noLimit({ from: '\u0000' }).split('\u0000');
</script>

<template>
  <section class="panel usage" aria-labelledby="rk-usage-title">
    <header class="panel-head">
      <h2 id="rk-usage-title" class="h3">{{ t.account.usage.title }}</h2>
      <p>{{ t.account.usage.help }}</p>
    </header>

    <div v-if="loading" class="usage-body" aria-hidden="true">
      <span class="skel" style="width: 40%; height: 0.9rem"></span>
      <span class="skel" style="height: 6px"></span>
    </div>

    <div v-else-if="healthy" class="usage-body">
      <p>{{ noLimitBefore }}<b>{{ byok?.from }}</b>{{ noLimitAfter }}</p>
    </div>

    <div v-else class="usage-body">
      <p class="tabular">{{ t.account.usage.sentToday({ used, limit }) }}</p>
      <div
        class="meter"
        :class="{ 'is-high': pct >= 80 }"
        :style="{ '--pct': `${pct}%` }"
        role="meter"
        :aria-label="t.account.usage.meterLabel"
        :aria-valuenow="used"
        aria-valuemin="0"
        :aria-valuemax="limit"
        :aria-valuetext="t.account.usage.meterValue({ used, limit })"
      ></div>
      <p class="usage-note">{{ t.account.usage.note({ limit, digestAt }) }} <NeedMore /></p>
    </div>
  </section>
</template>

<style scoped src="./account-panel.css"></style>
<style scoped>
.usage-body {
  display: grid;
  gap: var(--s-2);
}
.usage-note {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
</style>
