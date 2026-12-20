<script setup lang="ts">
import { computed } from 'vue';
import Icon from '../../ui/Icon.vue';
import TurnstileRow from './TurnstileRow.vue';
import { honeypotSnippet, riskyFields as findRisky } from './settingsHelpers';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

const { current, draft, errors, fieldNames, limits, isList } = useFormSettings();

const snippet = computed(() => honeypotSnippet(draft.honeypotField));
const riskyFields = computed(() => findRisky(fieldNames.value));
</script>

<template>
  <section id="fs-panel-spam" role="tabpanel" aria-labelledby="fs-tab-spam" tabindex="0" class="panel">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.spam.title }}</h2>
      <p class="muted">{{ isList ? t.lists.spamSub : t.settings.spam.sub({ days: limits.spamRetentionDays }) }}</p>
    </header>

    <div class="row">
      <div class="row-text">
        <label class="row-title" for="fs-honeypot">{{ t.settings.spam.honeypot }}</label>
        <p class="row-desc" v-html="t.settings.spam.honeypotDesc"></p>
      </div>
      <div class="row-control field">
        <div class="pwrow">
          <input
            id="fs-honeypot"
            v-model="draft.honeypotField"
            class="input mono"
            spellcheck="false"
            autocomplete="off"
            :placeholder="t.settings.spam.honeypotPlaceholder"
            :aria-invalid="errors.honeypot ? 'true' : undefined"
            :aria-describedby="errors.honeypot ? 'fs-honeypot-err fs-honeypot-hint' : 'fs-honeypot-hint'"
          />
          <button
            v-if="draft.honeypotField"
            type="button"
            class="btn btn-outline pwbtn"
            :aria-label="t.settings.spam.clearHoneypot"
            @click="draft.honeypotField = ''"
          >
            <Icon name="x" :size="16" /> {{ t.settings.spam.clear }}
          </button>
        </div>
        <p v-if="errors.honeypot" id="fs-honeypot-err" class="field-error"><Icon name="alert" :size="14" /> {{ errors.honeypot }}</p>
        <p id="fs-honeypot-hint" class="field-hint">
          {{
            current.honeypotField && !draft.honeypotField.trim()
              ? t.settings.spam.removesCustom({ field: current.honeypotField })
              : t.settings.spam.honeypotOptional
          }}
        </p>
        <div class="codeblock codeblock-compact">
          <div class="cb-head">
            <span class="label cb-name">HTML</span>
            <button type="button" class="btn btn-ghost btn-xs copy-btn" :data-copy="snippet" :data-copy-toast="t.settings.spam.honeypotCopied">
              <span class="copy-idle"><Icon name="copy" :size="14" /><span>{{ t.common.copy }}</span></span>
              <span class="copy-done" aria-hidden="true"><Icon name="check" :size="14" /><span>{{ t.common.copied }}</span></span>
            </button>
          </div>
          <div class="cb-body"><pre><code>{{ snippet }}</code></pre></div>
        </div>
      </div>
    </div>

    <TurnstileRow />

    <!-- A sign-up has no message to read or risky fields to hold, so a list only has the checks above. -->
    <template v-if="!isList">
      <div class="row">
        <div class="row-text">
          <label class="row-title" for="fs-ai">{{ t.settings.spam.ai }}</label>
          <p class="row-desc">{{ t.settings.spam.aiDesc }}</p>
        </div>
        <div class="row-control switchrow">
          <input id="fs-ai" v-model="draft.aiSpamScoring" type="checkbox" class="switch" />
          <span>{{ draft.aiSpamScoring ? t.settings.spam.on : t.settings.spam.off }}</span>
        </div>
      </div>

      <div class="row">
        <div class="row-text">
          <label class="row-title" for="fs-server">{{ t.settings.spam.serverPosts }}</label>
          <p class="row-desc">{{ t.settings.spam.serverPostsDesc }}</p>
        </div>
        <div class="row-control switchrow">
          <input id="fs-server" v-model="draft.serverPosts" type="checkbox" class="switch" />
          <span>{{ draft.serverPosts ? t.settings.spam.on : t.settings.spam.off }}</span>
        </div>
      </div>

      <div class="row">
        <div class="row-text">
          <p class="row-title">{{ t.settings.spam.phishing }} <span class="tag tag-ok">{{ t.settings.spam.alwaysOn }}</span></p>
          <p class="row-desc" v-html="t.settings.spam.phishingDesc"></p>
        </div>
        <div class="row-control">
          <p v-if="fieldNames === null || !fieldNames.length" class="hint-line muted">{{ t.settings.spam.checkedLater }}</p>
          <p v-else-if="!riskyFields.length" class="hint-line"><span class="tag tag-ok">{{ t.settings.spam.allClear }}</span> {{ t.settings.spam.noRisky }}</p>
          <p v-else class="hint-line"><span class="tag tag-signal">{{ t.settings.spam.held }}</span> {{ t.settings.spam.riskyFields }} <span class="mono">{{ riskyFields.join(', ') }}</span></p>
        </div>
      </div>

      <div class="row">
        <div class="row-text">
          <p class="row-title">{{ t.settings.spam.alwaysOn }}</p>
        </div>
        <div class="row-control">
          <ul class="facts" role="list">
            <li>{{ t.settings.spam.rateLimit({ perVisitor: limits.ratePerIpPerMinute, perForm: limits.ratePerFormPerMinute }) }}</li>
            <li>{{ t.settings.spam.otherChecks }}</li>
          </ul>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped src="./secret-input.css"></style>
<style scoped>
.switchrow {
  display: flex;
  align-items: center;
  gap: var(--s-3);
}
.facts {
  display: grid;
  gap: var(--s-1);
  color: var(--fg-muted);
}
</style>
