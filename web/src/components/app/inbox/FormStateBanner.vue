<script setup lang="ts">
/** Why the form isn't taking (or delivering) post: awaiting confirmation, switched off, or paused, with the resume switch. */
import { computed, ref } from 'vue';
import type { Form } from '../../../lib/api/types';
import { api } from '../../../lib/api/endpoints';
import { toForm } from '../../../lib/api/adapters';
import { friendlyError } from '../../../lib/api/errors';
import { announceFormsChanged } from '../../../lib/api/store';
import { toast } from '../../../lib/toast';
import { ago } from '../InboxUtils';
import { emailAddressOf } from './formStatus';
import InboxBanner from './InboxBanner.vue';
import { t } from '../../../i18n';

const props = defineProps<{ form: Form; now: number }>();
const formStatus = defineModel<Form['status']>('formStatus', { required: true });
const emit = defineEmits<{ 'form-updated': [form: Form] }>();

/** Once paused, the banner stays (as "Back in business") after resuming. */
const wasPaused = props.form.status === 'paused';
const pauseBusy = ref(false);

const awaitingTitle = computed(() => {
  const email = emailAddressOf(props.form.emailEndpoint);
  return email ? t.inbox.banners.awaiting({ email }) : t.inbox.banners.awaitingNoEmail;
});

async function togglePaused(e: Event) {
  const input = e.target as HTMLInputElement;
  const on = input.checked;
  const prev = formStatus.value;
  formStatus.value = on ? 'active' : 'paused';
  pauseBusy.value = true;
  try {
    const dto = await api.updateForm(props.form.id, { status: on ? 'active' : 'paused' });
    emit('form-updated', toForm(dto, props.form.daily));
    announceFormsChanged();
    toast(on ? t.inbox.banners.resumedToast : t.inbox.banners.pausedToast);
  } catch (err) {
    formStatus.value = prev;
    input.checked = prev === 'active';
    toast((on ? t.inbox.banners.resumeFailed : t.inbox.banners.pauseFailed)({ reason: friendlyError(err) }));
  } finally {
    pauseBusy.value = false;
  }
}
</script>

<template>
  <InboxBanner v-if="formStatus === 'pending_confirmation'" class="notice-warn" icon="mail" :title="awaitingTitle">
    <p>{{ t.inbox.banners.awaitingBody({ ago: ago(form.createdAt, now) }) }}</p>
  </InboxBanner>
  <InboxBanner v-else-if="formStatus === 'disabled'" class="notice-signal" icon="lock" :title="t.inbox.banners.disabledTitle">
    <p>{{ form.flag ? t.inbox.banners.disabledBodyFlag({ flag: form.flag }) : t.inbox.banners.disabledBody }}</p>
  </InboxBanner>
  <InboxBanner
    v-else-if="wasPaused || formStatus === 'paused'"
    :class="formStatus === 'active' ? 'notice-ok' : ''"
    :icon="formStatus === 'active' ? 'play' : 'pause'"
    :title="formStatus === 'active' ? t.inbox.banners.resumedTitle : t.inbox.banners.pausedTitle"
  >
    <p v-if="formStatus === 'active'">{{ t.inbox.banners.resumedBody }}</p>
    <p v-else>{{ t.inbox.banners.pausedBody }}</p>
    <label class="banner-switch">
      <input type="checkbox" role="switch" class="switch" :checked="formStatus === 'active'" :disabled="pauseBusy" @change="togglePaused" />
      <span>{{ formStatus === 'active' ? t.inbox.banners.accepting : t.inbox.banners.resume }}</span>
    </label>
  </InboxBanner>
</template>

<style scoped>
.banner-switch {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  font-weight: 600;
  font-size: var(--fs-sm);
  cursor: pointer;
}
</style>
