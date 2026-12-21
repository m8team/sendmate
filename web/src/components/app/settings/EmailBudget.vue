<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import NeedMore from '../shell/NeedMore.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

/** Today's instant-email meter, or "unlimited" when the account sends with its own Resend key. */
const { emailSettings, budget } = useFormSettings();
const { used, emailLimit, byok, simulating, pct, overCap, digestAt, toggleCapPreview } = budget;
</script>

<template>
  <div class="row-control budget">
    <template v-if="!emailSettings">
      <span class="skel" style="height: 1rem; width: 60%"></span>
      <span class="skel" style="height: 18px"></span>
    </template>
    <template v-else-if="byok">
      <p>{{ t.settings.budget.byok }}</p>
    </template>
    <template v-else>
      <div class="budget-row">
        <span class="tabular">{{ t.settings.budget.used({ used, limit: emailLimit }) }}</span>
        <span v-if="overCap" class="tag tag-warn">{{ t.settings.budget.limitReached }}</span>
      </div>
      <div
        class="meter"
        :class="{ 'is-high': pct >= 80 }"
        :style="{ '--pct': `${pct}%` }"
        role="meter"
        :aria-label="t.settings.budget.meterLabel"
        :aria-valuenow="used"
        aria-valuemin="0"
        :aria-valuemax="emailLimit"
        :aria-valuetext="t.settings.budget.meterValue({ used, limit: emailLimit })"
      ></div>
      <div v-if="overCap" class="notice notice-warn budget-notice" role="status">
        <span class="notice-icon"><Icon name="clock" :size="18" /></span>
        <p class="notice-title">{{ t.settings.budget.overTitle }}</p>
        <div class="notice-body">
          <p>{{ t.settings.budget.overBody({ time: digestAt }) }}</p>
        </div>
      </div>
      <div class="budget-foot">
        <a href="/app/account/email">{{ t.settings.budget.removeLimit }}</a>
        <button type="button" class="btn btn-ghost btn-xs" :aria-pressed="simulating" @click="toggleCapPreview">
          {{ simulating ? t.settings.budget.showReal : t.settings.budget.preview }}
        </button>
      </div>
      <p class="budget-more"><NeedMore /></p>
    </template>
    <p v-if="emailSettings?.byok.configured && !emailSettings.byok.healthy" class="notice notice-signal">
      <span class="notice-icon"><Icon name="alert" :size="18" /></span>
      <span class="notice-body" v-html="t.settings.budget.keyRejected"></span>
    </p>
  </div>
</template>

<style scoped>
.budget-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--s-3);
  font-size: var(--fs-sm);
}
.budget-notice {
  margin-top: var(--s-2);
}
.budget-more {
  font-size: var(--fs-xs);
}
.budget-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-2);
  font-size: var(--fs-sm);
}
</style>
