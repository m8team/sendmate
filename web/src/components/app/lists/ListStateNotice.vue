<script setup lang="ts">
/** Why a list isn't simply taking sign-ups: waiting for its owner to confirm, paused, or switched off. */
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import { emailAddressOf } from '../inbox/formStatus';
import { bold } from '../settings/settingsHelpers';
import { formPath } from '../../../lib/api/session';
import type { Form } from '../../../lib/api/types';
import { t } from '../../../i18n';

const props = defineProps<{ form: Form }>();

const address = computed(() => bold(emailAddressOf(props.form.emailEndpoint) ?? t.settings.banner.theAddress));
</script>

<template>
  <div v-if="form.status === 'pending_confirmation'" class="notice notice-warn">
    <span class="notice-icon"><Icon name="clock" :size="18" /></span>
    <p class="notice-title">{{ t.settings.banner.pendingTitle }}</p>
    <div class="notice-body">
      <p v-html="t.lists.state.pendingBody({ address })"></p>
    </div>
  </div>
  <div v-else-if="form.status === 'paused'" class="notice">
    <span class="notice-icon"><Icon name="pause" :size="18" /></span>
    <p class="notice-title">{{ t.lists.state.pausedTitle }}</p>
    <div class="notice-body">
      <p>{{ t.lists.state.pausedBody }}</p>
      <p><a :href="`${formPath(form)}/settings#danger`">{{ t.lists.state.openSettings }}</a></p>
    </div>
  </div>
  <div v-else-if="form.status === 'disabled'" class="notice notice-signal">
    <span class="notice-icon"><Icon name="lock" :size="18" /></span>
    <p class="notice-title">{{ t.lists.state.disabledTitle }}</p>
    <div class="notice-body">
      <p>{{ t.lists.state.disabledBody({ flag: form.flag }) }}</p>
    </div>
  </div>
</template>
