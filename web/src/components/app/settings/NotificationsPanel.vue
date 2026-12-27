<script setup lang="ts">
import { computed } from 'vue';
import { defaultFormName } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import NeedMore from '../shell/NeedMore.vue';
import EmailBudget from './EmailBudget.vue';
import { hasReplyToField, subjectSnippet } from './settingsHelpers';
import { useFormSettings } from './useFormSettings';
import { intlLocale, t } from '../../../i18n';
import { escapeHtml } from './settingsHelpers';

const { draft, savedName, fieldNames, chans, budget, selectTab, zeroSignupAddress } = useFormSettings();
const { digestAt } = budget;

const hasReplyField = computed(() => hasReplyToField(fieldNames.value));
const emailChannels = computed(() => chans.filter((c) => c.type === 'email'));
// Still named after its address: notifications go by the website instead (worker/src/pipeline/message-site.ts).
const unnamed = computed(() => zeroSignupAddress.value !== null && savedName.value === defaultFormName(zeroSignupAddress.value));
const snippet = computed(() => subjectSnippet(savedName.value));
const emailTo = computed(() => new Intl.ListFormat(intlLocale, { type: 'unit' }).format(emailChannels.value.map((c) => c.label)));
</script>

<template>
  <section id="fs-panel-notifications" role="tabpanel" aria-labelledby="fs-tab-notifications" tabindex="0" class="panel">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.notifications.title }}</h2>
      <p class="muted">{{ t.settings.notifications.sub }}</p>
    </header>

    <div class="row">
      <div class="row-text">
        <p id="fs-notify-title" class="row-title">{{ t.settings.notifications.emailMe }}</p>
        <p v-if="emailChannels.length" class="row-desc">
          {{ t.settings.notifications.emailTo({ names: emailTo }) }} ·
          <button type="button" class="linkish" @click="selectTab('channels', true)">{{ t.settings.notifications.change }}</button>
        </p>
      </div>
      <div v-if="!emailChannels.length" class="row-control">
        <p class="muted">{{ t.settings.notifications.noEmail }}</p>
        <p><button type="button" class="btn btn-outline btn-sm" @click="selectTab('channels', true)">{{ t.settings.notifications.addEmail }}</button></p>
      </div>
      <div v-else class="row-control options" role="radiogroup" aria-labelledby="fs-notify-title">
        <label class="option" :class="{ on: draft.notify === 'instant' }">
          <input v-model="draft.notify" type="radio" class="check" name="fs-notify" value="instant" />
          <span class="option-body">
            <span class="option-title"><Icon name="zap" :size="16" /> {{ t.settings.notifications.instantTitle }}</span>
            <span class="option-desc">{{ t.settings.notifications.instantDesc }}</span>
          </span>
        </label>
        <label class="option" :class="{ on: draft.notify === 'digest' }">
          <input v-model="draft.notify" type="radio" class="check" name="fs-notify" value="digest" />
          <span class="option-body">
            <span class="option-title"><Icon name="inbox" :size="16" /> {{ t.settings.notifications.digestTitle }}</span>
            <span class="option-desc">{{ t.settings.notifications.digestDesc({ time: digestAt }) }}</span>
          </span>
        </label>
        <label class="option" :class="{ on: draft.notify === 'off' }">
          <input v-model="draft.notify" type="radio" class="check" name="fs-notify" value="off" />
          <span class="option-body">
            <span class="option-title"><Icon name="minus" :size="16" /> {{ t.settings.notifications.offTitle }}</span>
            <span class="option-desc">{{ t.settings.notifications.offDesc }}</span>
          </span>
        </label>
      </div>
    </div>

    <div class="row">
      <div class="row-text">
        <p class="row-title">{{ t.settings.notifications.limitTitle }}</p>
        <p class="row-desc">{{ t.settings.notifications.limitDesc({ time: digestAt }) }}</p>
      </div>
      <EmailBudget />
    </div>

    <div class="row">
      <div class="row-text">
        <p class="row-title">{{ t.settings.notifications.replyTitle }}</p>
        <p class="row-desc">{{ t.settings.notifications.replyDesc }}</p>
        <p class="row-desc"><NeedMore :lead="t.settings.notifications.autoReply" :label="t.settings.notifications.autoReplyTell" /></p>
      </div>
      <div class="row-control">
        <p v-if="fieldNames === null || !fieldNames.length" class="hint-line" v-html="t.settings.notifications.replyAdd"></p>
        <p v-else-if="hasReplyField" class="hint-line">
          <span class="tag tag-ok">{{ t.settings.notifications.ready }}</span> <span v-html="t.settings.notifications.replyUsing"></span>
        </p>
        <p v-else class="hint-line">
          <span class="tag tag-warn">{{ t.settings.notifications.noEmailField }}</span> <span v-html="t.settings.notifications.replyAdd"></span>
        </p>
      </div>
    </div>

    <div class="row">
      <div class="row-text">
        <p class="row-title">{{ t.settings.notifications.subjectTitle }}</p>
        <p class="row-desc" v-html="unnamed ? t.settings.notifications.subjectDescUnnamed : t.settings.notifications.subjectDesc({ name: escapeHtml(savedName) })"></p>
      </div>
      <div class="row-control">
        <div class="codeblock codeblock-compact">
          <div class="cb-head">
            <span class="label cb-name">HTML</span>
            <button type="button" class="btn btn-ghost btn-xs copy-btn" :data-copy="snippet" :data-copy-toast="t.settings.notifications.snippetCopied">
              <span class="copy-idle"><Icon name="copy" :size="14" /><span>{{ t.common.copy }}</span></span>
              <span class="copy-done" aria-hidden="true"><Icon name="check" :size="14" /><span>{{ t.common.copied }}</span></span>
            </button>
          </div>
          <div class="cb-body"><pre><code>{{ snippet }}</code></pre></div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped src="./option-cards.css"></style>
<style scoped>
.linkish {
  padding: 0;
  border: 0;
  background: none;
  color: var(--signal-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.18em;
}
</style>
