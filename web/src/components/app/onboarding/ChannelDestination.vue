<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import DestinationCard from './DestinationCard.vue';
import { channelMeta, hints, placeholders, type AddableChannel } from '../SettingsChannelRules';
import { useOnboarding } from './useOnboarding';
import { t } from '../../../i18n';

defineProps<{ ch: AddableChannel }>();

const { chOn, chDraft, chErr, chLabel } = useOnboarding();
</script>

<template>
  <DestinationCard
    v-model="chOn[ch]"
    :icon="channelMeta[ch].icon"
    :name="channelMeta[ch].name"
    :sub="ch === 'webhook' ? t.onboarding.channel.webhookSub : ch === 'telegram' ? t.onboarding.channel.telegramSub : t.onboarding.channel.chatSub"
  >
    <div class="field sub-label">
      <label class="field-label" :for="`ob-${ch}-label`">{{ t.onboarding.channel.label }} <span class="muted">{{ t.onboarding.destinations.optional }}</span></label>
      <input
        :id="`ob-${ch}-label`"
        v-model="chLabel[ch]"
        class="input"
        maxlength="60"
        autocomplete="off"
        :placeholder="ch === 'webhook' ? t.onboarding.channel.webhookPlaceholder : ch === 'telegram' ? t.onboarding.channel.telegramPlaceholder : t.onboarding.channel.chatPlaceholder"
      />
    </div>
    <template v-if="ch === 'telegram'">
      <div class="sub-grid">
        <div class="field">
          <label class="field-label" :for="`ob-${ch}-token`">{{ t.onboarding.channel.botToken }}</label>
          <input
            :id="`ob-${ch}-token`"
            v-model="chDraft[ch].botToken"
            class="input mono"
            autocomplete="off"
            spellcheck="false"
            placeholder="123456789:AAH…"
            :aria-invalid="chErr[ch].botToken ? 'true' : undefined"
            :aria-describedby="chErr[ch].botToken ? `ob-${ch}-token-err` : undefined"
          />
          <p v-if="chErr[ch].botToken" :id="`ob-${ch}-token-err`" class="field-error"><Icon name="alert" :size="14" /> {{ chErr[ch].botToken }}</p>
        </div>
        <div class="field">
          <label class="field-label" :for="`ob-${ch}-chat`">{{ t.onboarding.channel.chatId }}</label>
          <input
            :id="`ob-${ch}-chat`"
            v-model="chDraft[ch].chatId"
            class="input mono"
            autocomplete="off"
            spellcheck="false"
            placeholder="-1001234567890"
            :aria-invalid="chErr[ch].chatId ? 'true' : undefined"
            :aria-describedby="chErr[ch].chatId ? `ob-${ch}-chat-err` : undefined"
          />
          <p v-if="chErr[ch].chatId" :id="`ob-${ch}-chat-err`" class="field-error"><Icon name="alert" :size="14" /> {{ chErr[ch].chatId }}</p>
        </div>
      </div>
      <p class="field-hint">{{ hints[ch] }}</p>
    </template>
    <div v-else class="field">
      <label class="field-label" :for="`ob-${ch}-url`">{{ ch === 'webhook' ? t.onboarding.channel.endpointUrl : t.onboarding.channel.webhookUrl({ channel: channelMeta[ch].name }) }}</label>
      <input
        :id="`ob-${ch}-url`"
        v-model="chDraft[ch].url"
        class="input mono"
        type="url"
        autocomplete="off"
        spellcheck="false"
        :placeholder="placeholders[ch]"
        :aria-invalid="chErr[ch].url ? 'true' : undefined"
        :aria-describedby="chErr[ch].url ? `ob-${ch}-url-err ob-${ch}-url-hint` : `ob-${ch}-url-hint`"
      />
      <p v-if="chErr[ch].url" :id="`ob-${ch}-url-err`" class="field-error"><Icon name="alert" :size="14" /> {{ chErr[ch].url }}</p>
      <p :id="`ob-${ch}-url-hint`" class="field-hint">{{ hints[ch] }}</p>
    </div>
  </DestinationCard>
</template>

<style scoped>
.sub-label {
  margin-bottom: var(--s-3);
}
.sub-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: var(--s-3);
}

@media (max-width: 560px) {
  .sub-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
