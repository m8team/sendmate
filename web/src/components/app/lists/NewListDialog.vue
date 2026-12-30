<script setup lang="ts">
/** "New list": a name, then the new list's page. Closing it (Cancel, ×, Escape or clicking outside) makes nothing. */
import { onMounted, ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import NeedMore from '../shell/NeedMore.vue';
import { api } from '../../../lib/api/endpoints';
import { errorCode, friendlyError } from '../../../lib/api/errors';
import { formPath } from '../../../lib/api/session';
import { announceFormsChanged } from '../../../lib/api/store';
import { t } from '../../../i18n';

const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const name = ref('');
const busy = ref(false);
const error = ref('');
const atLimit = ref(false);

onMounted(() => dialog.value?.showModal());

async function create() {
  if (busy.value || !name.value.trim()) return;
  busy.value = true;
  error.value = '';
  atLimit.value = false;
  try {
    const list = await api.createList(name.value);
    announceFormsChanged();
    window.location.href = formPath(list);
  } catch (err) {
    error.value = friendlyError(err);
    atLimit.value = errorCode(err) === 'form_limit_reached';
    busy.value = false;
  }
}

/** A click on the backdrop lands on the dialog element itself. */
function onBackdrop(e: MouseEvent) {
  if (e.target === dialog.value) dialog.value?.close();
}
</script>

<template>
  <dialog ref="dialog" class="nl" aria-labelledby="nl-title" @close="emit('close')" @click="onBackdrop">
    <form class="nl-inner" novalidate @submit.prevent="create">
      <header class="nl-head">
        <h2 id="nl-title" class="nl-title">{{ t.lists.create.title }}</h2>
        <button type="button" class="icon-btn" :aria-label="t.common.close" @click="dialog?.close()"><Icon name="x" :size="16" /></button>
      </header>
      <p class="nl-sub">{{ t.lists.create.sub }}</p>

      <div class="field nl-field">
        <label class="field-label" for="nl-name">{{ t.lists.create.nameLabel }}</label>
        <input
          id="nl-name"
          v-model="name"
          class="input"
          maxlength="100"
          autocomplete="off"
          autofocus
          :placeholder="t.lists.create.namePlaceholder"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? 'nl-err' : undefined"
        />
        <p v-if="error" id="nl-err" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
        <p v-if="atLimit" class="field-hint"><NeedMore /></p>
      </div>

      <footer class="nl-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="dialog?.close()">{{ t.common.cancel }}</button>
        <button type="submit" class="btn btn-signal btn-sm" :aria-disabled="busy || !name.trim() ? 'true' : undefined">
          {{ busy ? t.lists.create.creating : t.lists.create.create }}
        </button>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.nl {
  /* The global reset zeroes dialog margins; put the browser's centring back. */
  inset: 0;
  margin: auto;
  width: min(26rem, calc(100vw - 2rem));
  height: fit-content;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  background: var(--bg-raised);
  color: var(--fg);
}
.nl::backdrop {
  background: color-mix(in srgb, var(--inv-bg) 55%, transparent);
}
.nl-inner {
  padding: var(--s-5);
}
.nl-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--s-3);
}
.nl-title {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: var(--track-title);
}
.nl-head .icon-btn {
  margin-block-start: -0.4rem;
  margin-inline-end: -0.5rem;
  color: var(--fg-muted);
}
.nl-sub {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.nl-field {
  margin-top: var(--s-4);
}
.nl-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--s-2);
  margin-top: var(--s-4);
}
</style>
