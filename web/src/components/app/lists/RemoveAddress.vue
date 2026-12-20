<script setup lang="ts">
/** "Remove an address", for unsubscribe and erasure requests: removes whoever signed up with it, and says how many went. */
import { ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { EMAIL_RE } from '../InboxUtils';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { t } from '../../../i18n';

const props = defineProps<{ listId: string }>();
const emit = defineEmits<{ removed: [] }>();

const email = ref('');
const busy = ref(false);
const error = ref('');
const result = ref('');

async function submit() {
  if (busy.value) return;
  const address = email.value.trim();
  result.value = '';
  error.value = EMAIL_RE.test(address) ? '' : t.lists.removeAddress.invalid;
  if (error.value) return;
  busy.value = true;
  try {
    const { removed } = await api.removeAddress(props.listId, address);
    result.value = removed ? t.lists.removeAddress.removed({ n: removed, email: address }) : t.lists.removeAddress.none({ email: address });
    email.value = '';
    if (removed) emit('removed');
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="app-section ra">
    <h2 class="app-section-title">{{ t.lists.removeAddress.title }}</h2>
    <p class="ra-desc">{{ t.lists.removeAddress.desc }}</p>
    <form class="field" novalidate @submit.prevent="submit">
      <label class="field-label" for="ra-email">{{ t.lists.removeAddress.label }}</label>
      <div class="ra-row">
        <input
          id="ra-email"
          v-model="email"
          class="input"
          type="email"
          autocomplete="off"
          spellcheck="false"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? 'ra-err' : undefined"
        />
        <button type="submit" class="btn btn-outline" :aria-disabled="busy ? 'true' : undefined">{{ busy ? t.lists.removeAddress.working : t.lists.removeAddress.submit }}</button>
      </div>
      <p v-if="error" id="ra-err" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
      <p v-else-if="result" class="ra-result" role="status">{{ result }}</p>
    </form>
  </section>
</template>

<style scoped>
.ra {
  max-width: 34rem;
}
.ra-desc {
  margin-bottom: var(--s-3);
  font-size: var(--fs-sm);
  color: var(--fg-muted);
}
.ra-row {
  display: flex;
  gap: var(--s-2);
}
.ra-row .input {
  flex: 1;
  min-width: 0;
}
.ra-result {
  font-size: var(--fs-sm);
}
</style>
