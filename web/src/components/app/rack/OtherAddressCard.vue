<script setup lang="ts">
/**
 * Shown on an empty rack. People often make an email-endpoint form for one address (hello@theirbusiness)
 * and sign in with another (their Gmail), then find an empty dashboard. Forms belong to the address in
 * their URL, so this lets them add and verify that address here; the link it gets offers to move its forms in.
 */
import { ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { invalidate } from '../../../lib/api/store';
import { addFormAddress } from '../../../lib/otherAddress';
import { t } from '../../../i18n';

/** The catalogue's HTML strings take the address already marked up: escaped, in bold. */
const strong = (s: string) => `<strong>${s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</strong>`;

defineProps<{ signedInAs: string }>();
const emit = defineEmits<{ claimed: [] }>();

const email = ref('');
const busy = ref(false);
const error = ref('');
const sentTo = ref('');

async function add() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    const result = await addFormAddress(email.value, api.addEmail);
    if (result.kind === 'invalid') {
      error.value = result.message;
      return;
    }
    invalidate('email-settings');
    if (result.kind === 'claimed') {
      invalidate('me');
      emit('claimed');
    } else {
      sentTo.value = result.email;
    }
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="oa" aria-labelledby="oa-title">
    <h2 id="oa-title" class="oa-title">{{ t.rack.otherAddress.title }}</h2>
    <p v-if="sentTo" class="oa-body" role="status" v-html="t.rack.otherAddress.sent({ email: strong(sentTo) })"></p>
    <template v-else>
      <p class="oa-body" v-html="t.rack.otherAddress.body({ email: strong(signedInAs) })"></p>
      <form class="oa-form" novalidate @submit.prevent="add">
        <label class="sr-only" for="oa-email">{{ t.rack.otherAddress.inputLabel }}</label>
        <input
          id="oa-email"
          v-model="email"
          class="input"
          type="email"
          autocomplete="email"
          placeholder="hello@yourbusiness.com"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? 'oa-err' : undefined"
        />
        <button type="submit" class="btn btn-outline" :aria-disabled="busy ? 'true' : undefined">{{ busy ? t.rack.otherAddress.sending : t.rack.otherAddress.send }}</button>
      </form>
      <p v-if="error" id="oa-err" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    </template>
  </section>
</template>

<style scoped>
.oa {
  display: grid;
  gap: var(--s-2);
  max-width: 40rem;
  margin-top: var(--s-6);
}
.oa-title {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.oa-body {
  color: var(--fg-muted);
}
.oa-body strong {
  color: var(--fg);
  font-weight: 600;
}
.oa-form {
  display: flex;
  gap: var(--s-2);
  margin-top: var(--s-1);
}
.oa-form .input {
  flex: 1;
  min-width: 0;
}
</style>
