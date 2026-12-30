<script setup lang="ts">
import { computed } from 'vue';
import { PRESETS, presetIndex, type Preset } from './calcLogic';

const props = defineProps<{ perForm: number; forms: number }>();
const emit = defineEmits<{ apply: [preset: Preset] }>();

const activePreset = computed(() => presetIndex(props.perForm, props.forms));
</script>

<template>
  <div>
    <p class="field-label" id="calc-presets">Try an example</p>
    <div class="preset-row" role="group" aria-labelledby="calc-presets">
      <button
        v-for="(p, i) in PRESETS"
        :key="p.label"
        type="button"
        class="preset"
        :aria-pressed="activePreset === i ? 'true' : 'false'"
        @click="emit('apply', p)"
      >
        {{ p.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  margin-top: var(--s-2);
}
.preset {
  min-height: 2.5rem;
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-2);
  background: transparent;
  color: var(--fg);
  font-size: var(--fs-sm);
  font-weight: 500;
}
@media (hover: hover) {
  .preset:hover {
    border-color: var(--fg);
    background: var(--pale);
  }
}
.preset[aria-pressed='true'] {
  border-color: var(--fg);
  background: var(--fg);
  color: var(--bg);
}
</style>
