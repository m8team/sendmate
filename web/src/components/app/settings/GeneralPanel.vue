<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import { validateRedirect } from '../SettingsChannelRules';
import AllowedDomains from './AllowedDomains.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

const { current, draft, errors, zeroSignupAddress, isList } = useFormSettings();

function blurRedirect() {
  errors.redirect = validateRedirect(draft.redirectUrl, draft.allowedOrigins);
}
</script>

<template>
  <section id="fs-panel-general" role="tabpanel" aria-labelledby="fs-tab-general" tabindex="0" class="panel">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.general.title }}</h2>
    </header>

    <div class="row">
      <div class="row-text">
        <label class="row-title" for="fs-name">{{ isList ? t.lists.settings.nameLabel : t.settings.general.nameLabel }}</label>
        <p class="row-desc">{{ t.settings.general.nameDesc }}</p>
      </div>
      <div class="row-control field">
        <input
          id="fs-name"
          v-model="draft.name"
          class="input"
          autocomplete="off"
          :aria-invalid="errors.name ? 'true' : undefined"
          :aria-describedby="errors.name ? 'fs-name-err' : undefined"
        />
        <p v-if="errors.name" id="fs-name-err" class="field-error"><Icon name="alert" :size="14" /> {{ errors.name }}</p>
      </div>
    </div>

    <div class="row">
      <div class="row-text">
        <p id="fs-endpoint-label" class="row-title">{{ t.settings.general.endpoint }}</p>
        <p class="row-desc" v-html="isList ? t.lists.settings.endpointDesc : t.settings.general.endpointDesc"></p>
      </div>
      <div class="row-control">
        <div class="endpoint" role="group" aria-labelledby="fs-endpoint-label">
          <span class="endpoint-url"><span class="ep-base">{{ current.endpointBase }}</span><span class="ep-id">{{ current.id }}</span></span>
          <button type="button" class="btn btn-ghost btn-sm copy-btn" :data-copy="current.endpoint" :data-copy-toast="t.settings.general.endpointCopied">
            <span class="copy-idle"><Icon name="copy" :size="16" /><span>{{ t.common.copy }}</span></span>
            <span class="copy-done" aria-hidden="true"><Icon name="check" :size="16" /><span>{{ t.common.copied }}</span></span>
          </button>
        </div>
        <div v-if="current.emailEndpoint" class="endpoint" role="group" :aria-label="t.settings.general.emailEndpoint">
          <span class="endpoint-url"><span class="ep-base">{{ current.endpointBase }}</span><span class="ep-id">{{ zeroSignupAddress }}</span></span>
          <button type="button" class="btn btn-ghost btn-sm copy-btn" :data-copy="current.emailEndpoint" :data-copy-toast="t.settings.general.emailEndpointCopied">
            <span class="copy-idle"><Icon name="copy" :size="16" /><span>{{ t.common.copy }}</span></span>
            <span class="copy-done" aria-hidden="true"><Icon name="check" :size="16" /><span>{{ t.common.copied }}</span></span>
          </button>
        </div>
      </div>
    </div>

    <AllowedDomains />

    <div class="row">
      <div class="row-text">
        <label class="row-title" for="fs-redirect">{{ isList ? t.lists.settings.redirectLabel : t.settings.general.redirectLabel }}</label>
        <p class="row-desc">{{ isList ? t.lists.settings.redirectDesc : t.settings.general.redirectDesc }}</p>
      </div>
      <div class="row-control field">
        <input
          id="fs-redirect"
          v-model="draft.redirectUrl"
          class="input mono"
          type="url"
          inputmode="url"
          spellcheck="false"
          :placeholder="`https://${(draft.allowedOrigins[0] ?? 'example.com').replace(/^\*\./, '')}/thanks`"
          :aria-invalid="errors.redirect ? 'true' : undefined"
          :aria-describedby="errors.redirect ? 'fs-redirect-err fs-redirect-hint' : 'fs-redirect-hint'"
          @blur="blurRedirect"
        />
        <p v-if="errors.redirect" id="fs-redirect-err" class="field-error"><Icon name="alert" :size="14" /> {{ errors.redirect }}</p>
        <p id="fs-redirect-hint" class="field-hint" v-html="t.settings.general.redirectHint"></p>
      </div>
    </div>
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
