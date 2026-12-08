<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import AddChannelForm from './AddChannelForm.vue';
import ChannelSlip from './ChannelSlip.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';
import { bold } from './settingsHelpers';

const { chans, limits, addChannel } = useFormSettings();
const { adding, checkInbox, openAdd, openAddEmail } = addChannel;
</script>

<template>
  <section id="fs-panel-channels" role="tabpanel" aria-labelledby="fs-tab-channels" tabindex="0" class="panel">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.channels.title }}</h2>
      <p class="muted">{{ t.settings.channels.sub({ n: limits.maxDeliveryAttempts }) }}</p>
    </header>

    <p v-if="!chans.length" class="empty">{{ t.settings.channels.empty }}</p>

    <div v-if="checkInbox" class="notice notice-accent fs-checkinbox" role="status">
      <span class="notice-icon"><Icon name="mail" :size="18" /></span>
      <p class="notice-title">{{ t.settings.channels.checkInboxTitle }}</p>
      <div class="notice-body">
        <p v-html="t.settings.channels.checkInboxBody({ address: bold(checkInbox) })"></p>
      </div>
    </div>

    <ul class="slips" role="list">
      <ChannelSlip v-for="c in chans" :key="c.id" :channel="c" />
    </ul>

    <div v-if="!adding" class="addrow">
      <button id="fs-add-channel" type="button" class="btn btn-outline" @click="openAdd"><Icon name="plus" /> {{ t.settings.channels.addChannel }}</button>
      <button id="fs-add-email" type="button" class="btn btn-outline" @click="openAddEmail"><Icon name="mail" /> {{ t.settings.channels.addEmail }}</button>
    </div>

    <AddChannelForm v-else />
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped>
.slips {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-3);
  padding-bottom: var(--s-4);
}
.empty {
  padding-bottom: var(--s-4);
  color: var(--fg-muted);
}
.addrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
}
.fs-checkinbox {
  margin-bottom: var(--s-4);
}
@media (max-width: 560px) {
  .addrow .btn {
    width: 100%;
  }
}
</style>
