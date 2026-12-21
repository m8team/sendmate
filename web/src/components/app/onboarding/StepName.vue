<script setup lang="ts">
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import NeedMore from '../shell/NeedMore.vue';
import OnboardingStep from './OnboardingStep.vue';
import { NAME_MAX } from './onboardingLogic';
import { useOnboarding } from './useOnboarding';
import { t } from '../../../i18n';

const { step, summary, go, name, nameError, atFormLimit, creating, submitName } = useOnboarding();

const edit = computed(() => (step.value !== 1 ? { label: t.common.edit, srLabel: t.onboarding.step.editName } : undefined));
</script>

<template>
  <OnboardingStep :n="1" :heading="t.onboarding.name.heading" :summary="step !== 1 ? summary[1] : undefined" :action="edit" @action="go(1)">
    <form v-if="step === 1" class="step-body" novalidate @submit.prevent="submitName">
      <div class="field">
        <label class="field-label" for="ob-name">{{ t.onboarding.name.label }}</label>
        <input
          id="ob-name"
          v-model="name"
          class="input"
          autocomplete="off"
          :placeholder="t.onboarding.name.placeholder"
          :maxlength="NAME_MAX + 20"
          :aria-invalid="nameError ? 'true' : undefined"
          :aria-describedby="nameError ? 'ob-name-hint ob-name-err' : 'ob-name-hint'"
        />
        <p id="ob-name-hint" class="field-hint">{{ t.onboarding.name.hint }}</p>
        <p v-if="nameError" id="ob-name-err" class="field-error"><Icon name="alert" :size="14" /> {{ nameError }}</p>
        <p v-if="atFormLimit" class="field-hint"><NeedMore /></p>
      </div>
      <div class="step-actions">
        <button type="submit" class="btn btn-signal" :aria-disabled="creating ? 'true' : undefined">
          <template v-if="creating">{{ t.onboarding.name.creating }}</template>
          <template v-else>{{ t.onboarding.step.continue }}</template>
        </button>
      </div>
    </form>
  </OnboardingStep>
</template>
