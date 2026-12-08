<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import { channelMeta } from '../SettingsChannelRules';
import ChannelTestResult from './ChannelTestResult.vue';
import WebhookSecret from './WebhookSecret.vue';
import type { ChanState } from './channelHelpers';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';
import { bold } from './settingsHelpers';

/** One channel as a routing slip: label, on/off switch, test and remove. */
defineProps<{ channel: ChanState }>();

const { clock, sendTest, startRename, stopRename, saveRename, toggleChannel, removeChannel, askRemove, keep } = useFormSettings();
</script>

<template>
  <li class="slip" :class="{ off: !channel.enabled }">
    <div class="slip-main">
      <span class="slip-icon" aria-hidden="true"><Icon :name="channelMeta[channel.type].icon" :size="20" /></span>
      <div class="slip-id">
        <form v-if="channel.renaming" class="slip-rename" novalidate @submit.prevent="saveRename(channel)" @keydown.esc.prevent="stopRename(channel)">
          <label class="sr-only" :for="`fs-rename-${channel.id}`">{{ t.settings.slip.labelField }}</label>
          <input
            :id="`fs-rename-${channel.id}`"
            v-model="channel.renameDraft"
            class="input"
            maxlength="80"
            autocomplete="off"
            :aria-invalid="channel.renameError ? 'true' : undefined"
            :aria-describedby="channel.renameError ? `fs-rename-err-${channel.id}` : undefined"
          />
          <button type="submit" class="btn btn-signal btn-sm" :aria-disabled="channel.busy ? 'true' : undefined">{{ t.common.save }}</button>
          <button type="button" class="btn btn-ghost btn-sm" @click="stopRename(channel)">{{ t.common.cancel }}</button>
          <p v-if="channel.renameError" :id="`fs-rename-err-${channel.id}`" class="field-error"><Icon name="alert" :size="14" /> {{ channel.renameError }}</p>
        </form>
        <h3 v-else :id="`fs-ch-${channel.id}`" class="slip-label">
          {{ channel.label }}
          <button :id="`fs-rename-btn-${channel.id}`" type="button" class="slip-rename-btn" :aria-label="t.settings.slip.renameNamed({ label: channel.label })" @click="startRename(channel)">
            <Icon name="settings" :size="14" /> <span>{{ t.settings.slip.rename }}</span>
          </button>
        </h3>
        <p class="slip-meta">
          <span class="slip-type">{{ channelMeta[channel.type].name }}</span>
          <span v-if="channel.type === 'email' && channel.recipientVerified === false" class="tag tag-warn">{{ t.settings.channels.notVerified }}</span>
          <span v-else-if="channel.type === 'email'" class="tag tag-ok">{{ t.settings.channels.verified }}</span>
        </p>
      </div>
      <label class="slip-switch">
        <input v-model="channel.enabled" type="checkbox" class="switch" :disabled="channel.busy" :aria-describedby="`fs-ch-${channel.id}`" @change="toggleChannel(channel)" />
        <span class="slip-switch-text">{{ channel.enabled ? t.settings.slip.on : t.settings.slip.off }}</span>
      </label>
    </div>

    <div v-if="channel.type === 'email' && channel.recipientVerified === false" class="secret">
      <p class="secret-help" v-html="t.settings.slip.waitingVerify"></p>
    </div>

    <WebhookSecret v-if="channel.type === 'webhook'" :channel="channel" />

    <div class="slip-foot">
      <ChannelTestResult :channel="channel" :now="clock" />
      <span class="sr-only" role="status" aria-live="polite">{{ channel.announce }}</span>

      <div v-if="!channel.confirmRemove" class="slip-actions">
        <button :id="`fs-test-${channel.id}`" type="button" class="btn btn-outline btn-sm" :aria-disabled="channel.testing ? 'true' : undefined" @click="sendTest(channel)">
          <Icon :name="channel.testing ? 'clock' : 'send'" :size="16" /> {{ channel.testing ? t.settings.slip.sending : t.settings.slip.sendTest }}
        </button>
        <button
          :id="`fs-remove-${channel.id}`"
          type="button"
          class="btn btn-ghost btn-sm slip-remove"
          :aria-label="t.settings.slip.removeNamed({ label: channel.label })"
          @click="askRemove(channel)"
        >
          <Icon name="trash" :size="16" /> {{ t.common.remove }}
        </button>
      </div>
      <div v-else class="slip-confirm" role="group" :aria-label="t.settings.slip.confirmLabel({ label: channel.label })">
        <span v-html="t.settings.slip.confirm({ label: bold(channel.label) })"></span>
        <button :id="`fs-keep-${channel.id}`" type="button" class="btn btn-ghost btn-sm" @click="keep(channel)">{{ t.settings.slip.keep }}</button>
        <button type="button" class="btn btn-danger btn-sm" :aria-disabled="channel.busy ? 'true' : undefined" @click="removeChannel(channel)">{{ t.settings.slip.yesRemove }}</button>
      </div>
    </div>
  </li>
</template>

<style scoped>
.slip {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  background: var(--bg);
}
.slip.off .slip-label {
  color: var(--fg-muted);
}
.slip-main {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  padding: var(--s-3) var(--s-4);
}
.slip-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--r-2);
  background: var(--bg-sunk);
}
.slip.off .slip-icon {
  color: var(--fg-muted);
}
.slip-id {
  flex: 1;
  min-width: 0;
}
.slip-label {
  font-size: var(--fs-sm);
  font-weight: 600;
  line-height: 1.4;
}
.slip-meta {
  display: flex;
  align-items: baseline;
  gap: var(--s-2);
  min-width: 0;
  margin-top: 0.15rem;
}
.slip-meta .slip-type,
.slip-meta .tag {
  flex: none;
}
.slip-type {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.slip-switch {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  cursor: pointer;
}
.slip-switch-text {
  width: 1.8rem;
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.slip-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--s-2) var(--s-4);
  padding: var(--s-2) var(--s-4);
  border-top: 1px solid var(--line);
}
.slip-actions,
.slip-confirm {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-2);
}
.slip-confirm {
  font-size: var(--fs-sm);
}
.slip-remove {
  color: var(--fg-muted);
}
.slip-remove:hover {
  color: var(--signal-text);
}
/* The "not verified yet" note, drawn like the webhook secret box. */
.secret {
  display: grid;
  gap: var(--s-2);
  margin: 0 var(--s-4) var(--s-3);
  padding: var(--s-3);
  background: var(--bg-sunk);
  border-radius: var(--r-2);
}
.secret-help {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}

.slip-rename {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
}
.slip-rename .input {
  flex: 1 1 12rem;
  min-width: 0;
  min-height: 2.25rem;
  padding-block: 0.3rem;
}
.slip-rename .field-error {
  flex-basis: 100%;
}
.slip-rename-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin-inline-start: var(--s-2);
  padding: 0.1rem 0.35rem;
  border: 0;
  border-radius: var(--r-2);
  background: transparent;
  color: var(--fg-muted);
  font-size: var(--fs-2xs);
  font-weight: 500;
  vertical-align: middle;
  cursor: pointer;
}
.slip-rename-btn:hover,
.slip-rename-btn:focus-visible {
  color: var(--fg);
  background: var(--bg-sunk);
}

@media (max-width: 560px) {
  .slip-main {
    padding: var(--s-3);
    align-items: flex-start;
  }
  .slip-icon {
    width: 2.1rem;
    height: 2.1rem;
  }
  .slip-meta {
    flex-direction: column;
    gap: 0;
  }
  .slip-switch-text {
    display: none;
  }
  .slip-foot {
    padding-inline: var(--s-3);
  }
  .slip-actions {
    width: 100%;
  }
  .slip-actions .btn-outline {
    flex: 1;
  }
  .secret {
    margin-inline: var(--s-3);
  }
}
</style>
