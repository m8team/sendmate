<script setup lang="ts">
import { computed } from 'vue';
import { modeOptions, type Mode } from './calcLogic';

const props = defineProps<{ /** Our sender's daily email cap. */ cap: number }>();
const mode = defineModel<Mode>({ required: true });

const options = computed(() => modeOptions(props.cap));
</script>

<template>
  <fieldset class="modes">
    <legend class="field-label">Email notifications go through</legend>
    <label v-for="m in options" :key="m.value" class="mode">
      <input v-model="mode" class="check" type="radio" name="calc-mode" :value="m.value" />
      <span class="mode-text">
        <span class="mode-label">{{ m.label }}</span>
        <span class="mode-hint">{{ m.hint }}</span>
      </span>
    </label>
  </fieldset>
</template>

<style scoped>
.modes {
  min-width: 0;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--line);
}
.modes legend {
  padding: 0;
  margin-bottom: var(--s-2);
}
.mode {
  display: flex;
  align-items: center;
  gap: var(--s-3);
  min-height: 3rem;
  padding-block: 0.65rem;
  border-top: 1px solid var(--line);
  cursor: pointer;
}
.mode:hover .check {
  border-color: var(--fg);
}
.mode-text {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--s-3);
}
.mode-label {
  font-weight: 500;
}
.mode-hint {
  color: var(--fg-muted);
}

@media (max-width: 420px) {
  .mode-text {
    flex-direction: column;
  }
}
</style>
