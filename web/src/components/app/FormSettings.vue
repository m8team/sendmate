<script setup lang="ts">
import Icon from '../ui/Icon.vue';
import type { Form } from '../../lib/api/types';
import { provideFormSettings, type FormSettingsProps } from './settings/useFormSettings';
import SettingsTabRail from './settings/SettingsTabRail.vue';
import GeneralPanel from './settings/GeneralPanel.vue';
import NotificationsPanel from './settings/NotificationsPanel.vue';
import ChannelsPanel from './settings/ChannelsPanel.vue';
import SpamPanel from './settings/SpamPanel.vue';
import DangerZonePanel from './settings/DangerZonePanel.vue';
import SaveBar from './settings/SaveBar.vue';
import { bold } from './settings/settingsHelpers';
import { t } from '../../i18n';

const props = defineProps<FormSettingsProps>();
const emit = defineEmits<{ 'form-updated': [form: Form] }>();

const { tab, current, status, zeroSignupAddress } = provideFormSettings(props, (form) => emit('form-updated', form));
</script>

<template>
  <div class="fs">
    <div v-if="status === 'pending_confirmation'" class="notice notice-warn fs-banner">
      <span class="notice-icon"><Icon name="clock" :size="20" /></span>
      <p class="notice-title">{{ t.settings.banner.pendingTitle }}</p>
      <div class="notice-body">
        <p v-html="t.settings.banner.pendingBody({ address: bold(zeroSignupAddress ?? t.settings.banner.theAddress) })"></p>
      </div>
    </div>
    <div v-else-if="status === 'disabled'" class="notice notice-signal fs-banner">
      <span class="notice-icon"><Icon name="lock" :size="20" /></span>
      <p class="notice-title">{{ t.settings.banner.disabledTitle }}</p>
      <div class="notice-body">
        <p>{{ t.settings.banner.disabledBody({ flag: current.flag || null }) }}</p>
      </div>
    </div>

    <div class="fs-layout">
      <SettingsTabRail />

      <div class="fs-panels">
        <GeneralPanel v-show="tab === 'general'" />
        <NotificationsPanel v-show="tab === 'notifications'" />
        <ChannelsPanel v-show="tab === 'channels'" />
        <SpamPanel v-show="tab === 'spam'" />
        <DangerZonePanel v-show="tab === 'danger'" />
      </div>
    </div>

    <SaveBar />
  </div>
</template>

<style scoped>
.fs {
  position: relative;
}
.fs-banner {
  margin-bottom: var(--s-5);
}
.fs-layout {
  display: grid;
  gap: var(--s-5);
}
</style>
