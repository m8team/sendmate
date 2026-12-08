<script setup lang="ts">
/** Why a submission wasn't delivered: held for review, filed as spam, or waiting for a captcha. */
import Icon from '../../ui/Icon.vue';
import type { Submission } from '../../../lib/api/types';
import { t } from '../../../i18n';

defineProps<{ s: Submission; spamRetentionDays: number }>();
const emit = defineEmits<{ release: [] }>();
</script>

<template>
  <div v-if="s.status === 'held'" class="notice notice-warn det-notice" role="note">
    <span class="notice-icon"><Icon name="alert" :size="20" /></span>
    <p class="notice-title">{{ t.inbox.notice.heldTitle }}</p>
    <div class="notice-body">
      <p>{{ t.inbox.notice.heldBody }}</p>
    </div>
  </div>
  <div v-else-if="s.status === 'spam'" class="notice det-notice" role="note">
    <span class="notice-icon"><Icon name="shield" :size="20" /></span>
    <p class="notice-title">{{ t.inbox.notice.spamTitle }}</p>
    <div class="notice-body">
      <p>{{ t.inbox.notice.spamBody({ days: spamRetentionDays }) }}</p>
      <p>
        <button type="button" class="btn btn-outline btn-sm" @click="emit('release')">
          <Icon name="check" :size="16" /> {{ s.deliveries.length ? t.inbox.notice.notSpamMove : t.inbox.notice.notSpamDeliver }}
        </button>
      </p>
    </div>
  </div>
  <div v-else-if="s.status === 'pending_challenge'" class="notice notice-warn det-notice" role="note">
    <span class="notice-icon"><Icon name="clock" :size="20" /></span>
    <p class="notice-title">{{ t.inbox.notice.captchaTitle }}</p>
    <div class="notice-body">
      <p>{{ t.inbox.notice.captchaBody }}</p>
    </div>
  </div>
</template>

<style scoped>
.det-notice .notice-body p + p {
  margin-top: 0.5rem;
}
</style>
