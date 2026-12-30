<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import { maskSecret, type ChanState } from './channelHelpers';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

/** A webhook's signing secret: revealed once after it's made, rotatable any time. */
defineProps<{ channel: ChanState }>();

const { limits, rotate } = useFormSettings();
</script>

<template>
  <div class="secret">
    <div class="secret-row">
      <span class="label">{{ t.settings.secret.label }}</span>
      <template v-if="channel.secret">
        <code class="secret-val">{{ channel.reveal ? channel.secret : maskSecret(channel.secret) }}</code>
        <button type="button" class="btn btn-ghost btn-xs" :aria-pressed="channel.reveal" @click="channel.reveal = !channel.reveal">
          <Icon :name="channel.reveal ? 'eye-off' : 'eye'" :size="14" /> {{ channel.reveal ? t.settings.secret.hide : t.settings.secret.reveal }}
        </button>
        <button type="button" class="btn btn-ghost btn-xs copy-btn" :data-copy="channel.secret" :data-copy-toast="t.settings.secret.copied">
          <span class="copy-idle"><Icon name="copy" :size="14" /><span>{{ t.common.copy }}</span></span>
          <span class="copy-done" aria-hidden="true"><Icon name="check" :size="14" /><span>{{ t.common.copied }}</span></span>
        </button>
      </template>
      <code v-else class="secret-val">whsec_••••••••••••••••••</code>
      <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="channel.busy ? 'true' : undefined" @click="rotate(channel)">
        <Icon name="refresh" :size="14" /> {{ t.settings.secret.rotate }}
      </button>
    </div>
    <p class="secret-help">
      <template v-if="channel.secret"><b>{{ t.settings.secret.copyNow }}</b>{{ ' ' }}</template>
      <template v-else>{{ t.settings.secret.onlyOnce }}{{ ' ' }}</template>
      <span v-html="t.settings.secret.howTo({ seconds: limits.webhookTimeoutSeconds })"></span>
    </p>
  </div>
</template>

<style scoped>
.secret {
  display: grid;
  gap: var(--s-2);
  margin: 0 var(--s-4) var(--s-3);
  margin-inline-start: calc(var(--s-4) + 2.25rem + var(--s-3));
  padding: var(--s-3);
  background: var(--bg-sunk);
  border-radius: var(--r-2);
}
.secret-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-2);
}
.secret-row .label {
  color: var(--fg-muted);
}
.secret-val {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap !important;
}
.secret-help {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.secret-help :deep(code) {
  white-space: normal;
}
@media (max-width: 560px) {
  .secret {
    margin-inline: var(--s-3);
  }
  .secret-row .label {
    flex-basis: 100%;
  }
  .secret-val {
    flex-basis: 100%;
    white-space: normal !important;
    overflow-wrap: anywhere;
  }
}
</style>
