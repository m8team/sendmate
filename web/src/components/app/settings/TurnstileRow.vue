<script setup lang="ts">
import { ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

/** Spam tab: the Cloudflare Turnstile mode, plus the secret key for "bring your own widget". */
const { draft, errors, hasStoredSecret, isList } = useFormSettings();
const showSecret = ref(false);
</script>

<template>
  <div class="row">
    <div class="row-text">
      <p id="fs-ts-title" class="row-title">Cloudflare Turnstile</p>
      <p class="row-desc">{{ t.settings.turnstile.desc }}</p>
    </div>
    <div class="row-control options" role="radiogroup" aria-labelledby="fs-ts-title">
      <label class="option" :class="{ on: draft.turnstile === 'off' }">
        <input v-model="draft.turnstile" type="radio" class="check" name="fs-ts" value="off" />
        <span class="option-body">
          <span class="option-title">{{ t.settings.turnstile.off }}</span>
          <span class="option-desc">{{ t.settings.turnstile.offDesc }}</span>
        </span>
      </label>
      <!-- sendm8's own challenge page is for form submissions: a list checks only its own widget. -->
      <template v-if="!isList">
        <label class="option" :class="{ on: draft.turnstile === 'challenge' }">
          <input v-model="draft.turnstile" type="radio" class="check" name="fs-ts" value="challenge" />
          <span class="option-body">
            <span class="option-title">{{ t.settings.turnstile.challenge }}</span>
            <span class="option-desc">{{ t.settings.turnstile.challengeDesc }}</span>
          </span>
        </label>
        <label class="option" :class="{ on: draft.turnstile === 'always' }">
          <input v-model="draft.turnstile" type="radio" class="check" name="fs-ts" value="always" />
          <span class="option-body">
            <span class="option-title">{{ t.settings.turnstile.always }}</span>
            <span class="option-desc">{{ t.settings.turnstile.alwaysDesc }}</span>
          </span>
        </label>
      </template>
      <label class="option" :class="{ on: draft.turnstile === 'byo' }">
        <input v-model="draft.turnstile" type="radio" class="check" name="fs-ts" value="byo" />
        <span class="option-body">
          <span class="option-title">{{ t.settings.turnstile.byo }}</span>
          <span class="option-desc">{{ t.settings.turnstile.byoDesc }}</span>
        </span>
      </label>
      <div v-if="draft.turnstile === 'byo'" class="field option-extra">
        <label class="field-label" for="fs-secret">{{ t.settings.turnstile.secretLabel }}</label>
        <div class="pwrow">
          <input
            id="fs-secret"
            v-model="draft.turnstileSecret"
            class="input mono"
            :type="showSecret ? 'text' : 'password'"
            autocomplete="off"
            spellcheck="false"
            :placeholder="hasStoredSecret ? t.settings.turnstile.savedPlaceholder : '0x4AAAAAAA…'"
            :aria-invalid="errors.secret ? 'true' : undefined"
            :aria-describedby="errors.secret ? 'fs-secret-err fs-secret-hint' : 'fs-secret-hint'"
          />
          <button type="button" class="btn btn-outline pwbtn" :aria-pressed="showSecret" @click="showSecret = !showSecret">
            <Icon :name="showSecret ? 'eye-off' : 'eye'" :size="16" /><span class="sr-only">{{ showSecret ? t.settings.turnstile.hideSecret : t.settings.turnstile.showSecret }}</span>
          </button>
        </div>
        <p v-if="errors.secret" id="fs-secret-err" class="field-error"><Icon name="alert" :size="14" /> {{ errors.secret }}</p>
        <p id="fs-secret-hint" class="field-hint">
          {{ hasStoredSecret ? t.settings.turnstile.savedHint : t.settings.turnstile.storedHint }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped src="./option-cards.css"></style>
<style scoped src="./secret-input.css"></style>
<style scoped>
.option-extra {
  padding: var(--s-3);
  border-top: 1px solid var(--line);
  background: var(--bg-sunk);
}
</style>
