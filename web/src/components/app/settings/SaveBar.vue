<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

/** Sticky "Unsaved changes" bar: appears once the draft differs from what's saved. */
const { dirty, deleted, errors, saving, save, discard } = useFormSettings();
</script>

<template>
  <Transition name="savebar">
    <div v-if="dirty && !deleted" class="savebar" role="region" :aria-label="t.settings.saveBar.unsaved">
      <p class="savebar-text">
        <span class="savebar-dot" aria-hidden="true"></span> <b>{{ errors.general ? t.settings.saveBar.notSaved : t.settings.saveBar.unsaved }}</b
        ><span v-if="errors.general" class="savebar-sub"> · {{ errors.general }}</span>
      </p>
      <div class="savebar-actions">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="saving" @click="discard">{{ t.settings.saveBar.discard }}</button>
        <button type="button" class="btn btn-signal btn-sm" :aria-disabled="saving ? 'true' : undefined" @click="save">
          <Icon :name="saving ? 'clock' : 'check'" :size="16" /> {{ saving ? t.common.saving : t.common.save }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.savebar {
  /* On the bar everything is in reverse. */
  --fg: var(--on-bar);
  --bg: var(--bar);
  --pale: var(--bar-hover);
  --line: var(--bar-hover);
  --fg-muted: var(--bar-muted);
  --focus-ring: var(--on-bar);
  position: sticky;
  bottom: var(--s-4);
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
  flex-wrap: wrap;
  margin-top: var(--s-5);
  padding: var(--s-2);
  padding-inline-start: var(--s-4);
  border-radius: var(--r-3);
  background: var(--bar);
  color: var(--on-bar);
}
.savebar-text {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0 var(--s-2);
  font-size: var(--fs-sm);
}
.savebar-sub {
  color: var(--fg-muted);
}
.savebar-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--signal);
}
.savebar-actions {
  margin-inline-start: auto;
  display: flex;
  gap: var(--s-2);
}
.savebar-enter-active,
.savebar-leave-active {
  transition:
    transform var(--dur-3) var(--ease-out),
    opacity var(--dur-2);
}
.savebar-enter-from,
.savebar-leave-to {
  transform: translateY(0.75rem);
  opacity: 0;
}
@media (max-width: 860px) {
  .savebar {
    bottom: var(--s-3);
  }
}
</style>
