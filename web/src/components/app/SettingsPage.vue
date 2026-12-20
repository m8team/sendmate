<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { FormKind, Limits } from '@sendm8/shared';
import { LIMITS } from '../../config/limits';
import FormLoader from './FormLoader.vue';
import FormSettings from './FormSettings.vue';
import { limits } from '../../config/site';
import { loadLimits } from '../../lib/api/store';
import type { Form } from '../../lib/api/types';
import { t } from '../../i18n';

/** Set by the page: a list's settings live under /app/lists. */
defineProps<{ kind?: FormKind }>();

const statusTag: Record<Form['status'], { cls: string; text: string }> = {
  active: { cls: 'tag-ok', text: t.settings.status.active },
  paused: { cls: 'tag-warn', text: t.settings.status.paused },
  pending_confirmation: { cls: 'tag-warn', text: t.settings.status.pending },
  disabled: { cls: 'tag-signal', text: t.settings.status.disabled },
};

/** Build-time defaults until /api/me brings the deployment's effective limits. */
const toSettingsLimits = (l: Limits) => ({
  digestHourUtc: l.digestHourUtc,
  spamRetentionDays: l.spamRetentionDays,
  // Not a tunable limit in the API: the Worker's fixed outbound timeout.
  webhookTimeoutSeconds: limits.webhookTimeoutSeconds,
  ratePerIpPerMinute: l.burstPerIpPerFormPerMinute,
  ratePerFormPerMinute: l.burstPerFormPerMinute,
  maxDeliveryAttempts: l.maxDeliveryAttempts,
  instantEmailsPerDay: l.instantEmailsPerUserPerDay,
});
const settingsLimits = ref(toSettingsLimits(LIMITS));
onMounted(async () => {
  settingsLimits.value = toSettingsLimits(await loadLimits().catch(() => LIMITS));
});
</script>

<template>
  <FormLoader v-slot="{ form, channels, rev, onFormUpdated }" :title-template="t.settings.titleTemplate" :crumb-index="1" variant="settings" :kind="kind">
    <header class="app-head">
      <div>
        <h1 class="app-title">{{ t.settings.title }}</h1>
        <p class="app-sub">
          {{ form.name }}
          <span v-if="form.status !== 'active'" class="tag" :class="statusTag[form.status].cls">{{ statusTag[form.status].text }}</span>
        </p>
      </div>
    </header>
    <FormSettings :key="rev" :form="form" :channels="channels" :limits="settingsLimits" @form-updated="onFormUpdated" />
  </FormLoader>
</template>


