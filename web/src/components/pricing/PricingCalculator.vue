<script setup lang="ts">
import { computed, ref } from 'vue';
import { limits } from '../../config/site';
import CalcPresets from './calculator/CalcPresets.vue';
import CalcSliders from './calculator/CalcSliders.vue';
import CalcModes from './calculator/CalcModes.vue';
import CalcVerdict from './calculator/CalcVerdict.vue';
import CalcTotals from './calculator/CalcTotals.vue';
import { STEPS, estimate, verdictFor, type Mode, type Preset } from './calculator/calcLogic';

const stepIndex = ref(STEPS.indexOf(8));
const forms = ref(2);
const mode = ref<Mode>('ours');

const perForm = computed(() => STEPS[stepIndex.value]);
const input = computed(() => ({ perForm: perForm.value, forms: forms.value, mode: mode.value }));
const result = computed(() => estimate(input.value, limits));
const verdict = computed(() => verdictFor(input.value, limits));

function applyPreset(p: Preset) {
  stepIndex.value = STEPS.indexOf(p.perForm);
  forms.value = p.forms;
}
</script>

<template>
  <div class="calc">
    <!-- Controls -->
    <form class="controls" @submit.prevent aria-labelledby="calc-title">
      <CalcPresets :per-form="perForm" :forms="forms" @apply="applyPreset" />
      <CalcSliders v-model:step-index="stepIndex" v-model:forms="forms" />
      <CalcModes v-model="mode" :cap="limits.emailsPerDay" />

      <p class="mini-verdict" aria-hidden="true">
        <span class="mini-label">Verdict</span>
        <span>{{ verdict.head }}</span>
      </p>
    </form>

    <!-- Readout -->
    <div class="readout">
      <CalcVerdict :verdict="verdict" />
      <CalcTotals :result="result" :mode="mode" :limits="limits" />
    </div>
  </div>
</template>

<style scoped>
.calc {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}

/* ---------- Controls ---------- */
.controls {
  --pad: clamp(1rem, 0.25rem + 2.4vw, 2rem);
  display: grid;
  align-content: start;
  gap: var(--s-6);
  min-width: 0;
  padding: var(--pad);
}

.mini-verdict {
  display: none;
  position: sticky;
  bottom: 0;
  z-index: 2;
  align-items: baseline;
  gap: var(--s-3);
  margin: 0 calc(var(--pad) * -1) calc(var(--pad) * -1);
  padding: 0.75rem var(--pad);
  background: var(--bar);
  color: var(--on-bar);
  font-size: var(--fs-sm);
  font-weight: 600;
  line-height: 1.3;
}
.mini-label {
  flex: none;
  color: var(--bar-muted);
  font-weight: 400;
}

/* ---------- Readout ---------- */
.readout {
  display: grid;
  align-content: space-between;
  gap: var(--s-5);
  min-width: 0;
  padding: clamp(1rem, 0.25rem + 2.4vw, 2rem);
  border-inline-start: 1px solid var(--line);
}

@media (max-width: 960px) {
  .calc {
    grid-template-columns: minmax(0, 1fr);
  }
  .mini-verdict {
    display: flex;
  }
  .readout {
    border-inline-start: 0;
  }
}
</style>
