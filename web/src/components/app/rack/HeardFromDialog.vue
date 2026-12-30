<script setup lang="ts">
/**
 * "How did you hear about sendm8?", asked once, in a small modal over the forms page. It lives here
 * rather than in onboarding because people who start with an email endpoint sign in straight to their
 * forms and never see onboarding (those who confirmed one may have answered on the confirmed page, and
 * aren't asked again). Tapping a choice saves it there and then; a name to tap and a few words come
 * after, as an optional extra that updates the same answer for a few minutes (heardFromFlow.ts).
 * Closing it before answering (Skip, ×, Escape or clicking outside) counts as skipping, and that's
 * remembered too, so nobody is asked twice.
 */
import { computed, nextTick, onMounted, ref } from 'vue';
import type { HeardFrom } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { invalidate } from '../../../lib/api/store';
import { HEARD_FROM_CHOICES, HEARD_FROM_DETAIL_MAX } from '../../../lib/heardFrom';
import { cleanDetail, detailOpen, extraFor, toggleName } from './heardFromFlow';
import { t } from '../../../i18n';

const emit = defineEmits<{ done: [answer: HeardFrom | 'skipped'] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const thanksHeading = ref<HTMLElement | null>(null);
/** The saved answer, once there is one. */
const answer = ref<HeardFrom | null>(null);
const answeredAt = ref(0);
const detail = ref('');
/** The detail as last saved, so Save says "Saved" only for what's really stored. */
const savedDetail = ref('');
const busy = ref(false);
const error = ref('');
let settled = false;

const extra = computed(() => (answer.value ? extraFor(answer.value) : null));

/** A moment after the page settles, so it doesn't pop up mid-load. */
onMounted(() => window.setTimeout(() => dialog.value?.showModal(), 600));

/** One tap: the answer is saved straight away. */
async function choose(source: HeardFrom) {
  if (busy.value || settled) return;
  busy.value = true;
  error.value = '';
  try {
    await api.heardFrom(source);
    settled = true;
    answer.value = source;
    answeredAt.value = Date.now();
    invalidate('me');
    // The question is answered: move focus to the thanks, so a screen reader says so and Tab goes on from there.
    await nextTick();
    thanksHeading.value?.focus();
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    busy.value = false;
  }
}

async function skip() {
  if (busy.value || settled) return;
  busy.value = true;
  try {
    await api.heardFrom('skipped');
    settled = true;
    invalidate('me');
  } catch {
    // Not remembered: it's asked again next time, which is no worse than before.
  } finally {
    busy.value = false;
    finish('skipped');
  }
}

/** The optional extra: a tapped name saves at once, typed words with Save. */
async function saveDetail(value: string) {
  if (busy.value || !answer.value) return;
  detail.value = value;
  if (!detailOpen(answeredAt.value)) return finish(answer.value);
  busy.value = true;
  error.value = '';
  try {
    await api.heardFromDetail(cleanDetail(value));
    savedDetail.value = cleanDetail(value);
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    busy.value = false;
  }
}

function finish(result: HeardFrom | 'skipped') {
  if (dialog.value?.open) dialog.value.close();
  emit('done', result);
}

/** Escape and the × both close the dialog: before an answer that's a skip, after one it's just closing. */
function onClose() {
  if (answer.value) emit('done', answer.value);
  else if (!settled) void skip();
}

/** A click on the backdrop lands on the dialog element itself. */
function onBackdrop(e: MouseEvent) {
  if (e.target === dialog.value) dialog.value?.close();
}
</script>

<template>
  <dialog ref="dialog" class="hf" aria-labelledby="hf-title" @close="onClose" @click="onBackdrop">
    <div class="hf-inner">
      <header class="hf-head">
        <h2 v-if="!answer" id="hf-title" class="hf-title">{{ t.rack.heardFrom.title }}</h2>
        <h2 v-else id="hf-title" ref="thanksHeading" class="hf-title hf-thanks" tabindex="-1"><Icon name="check" :size="16" /> {{ t.rack.heardFrom.thanks }}</h2>
        <button type="button" class="icon-btn" :aria-label="t.common.close" @click="dialog?.close()"><Icon name="x" :size="16" /></button>
      </header>

      <template v-if="!answer">
        <p id="hf-sub" class="hf-sub">{{ t.rack.heardFrom.sub }}</p>
        <ul class="hf-choices" role="list" aria-labelledby="hf-title" aria-describedby="hf-sub">
          <li v-for="(c, i) in HEARD_FROM_CHOICES" :key="c.value">
            <button type="button" class="hf-choice" :autofocus="i === 0" :aria-disabled="busy ? 'true' : undefined" @click="choose(c.value)">{{ c.label }}</button>
          </li>
        </ul>
        <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
        <footer class="hf-actions">
          <button type="button" class="btn btn-ghost btn-sm" :aria-disabled="busy ? 'true' : undefined" @click="dialog?.close()">{{ t.rack.heardFrom.skip }}</button>
        </footer>
      </template>

      <form v-else-if="extra" class="hf-extra" novalidate @submit.prevent="saveDetail(detail)">
        <p class="hf-sub">{{ HEARD_FROM_CHOICES.find((c) => c.value === answer)?.label }}</p>
        <fieldset v-if="extra.names" class="hf-names">
          <legend class="field-label">{{ t.rack.heardFrom.whichOne }} <span class="muted">{{ t.rack.heardFrom.optional }}</span></legend>
          <button
            v-for="name in extra.names"
            :key="name"
            type="button"
            class="btn btn-ghost btn-xs hf-name"
            :aria-pressed="savedDetail === name ? 'true' : 'false'"
            :aria-disabled="busy ? 'true' : undefined"
            @click="saveDetail(toggleName(savedDetail, name))"
          >
            {{ name }}
          </button>
        </fieldset>

        <div class="field hf-detail">
          <label class="field-label" for="hf-detail">{{ t.rack.heardFrom[extra.label] }} <span class="muted">{{ t.rack.heardFrom.optional }}</span></label>
          <div class="hf-detail-row">
            <input id="hf-detail" v-model="detail" class="input" :maxlength="HEARD_FROM_DETAIL_MAX" :placeholder="t.rack.heardFrom[extra.placeholder]" />
            <button type="submit" class="btn btn-outline btn-sm" :aria-disabled="busy ? 'true' : undefined">{{ t.common.save }}</button>
          </div>
        </div>

        <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
        <p class="hf-saved muted" role="status">{{ savedDetail && savedDetail === cleanDetail(detail) ? `${t.common.saved}: ${savedDetail}` : '' }}</p>

        <footer class="hf-actions">
          <button type="button" class="btn btn-signal btn-sm" @click="finish(answer)">{{ t.common.done }}</button>
        </footer>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
.hf-names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  margin: var(--s-3) 0 0;
  padding: 0;
  border: 0;
}
.hf-names legend {
  width: 100%;
  margin-bottom: var(--s-2);
  padding: 0;
}
/* Outlined, so they read as things to tap rather than words. */
.hf-name {
  border-color: var(--line-strong);
}
.hf-name[aria-pressed='true'] {
  border-color: var(--fg);
  background: var(--bg-sunk);
}
.hf {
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
.hf::backdrop {
  background: color-mix(in srgb, var(--inv-bg) 55%, transparent);
}
.hf[open] {
  animation: hf-in var(--dur-3) var(--ease-out);
}
@keyframes hf-in {
  from {
    transform: translateY(6px);
    opacity: 0;
  }
}
.hf-inner {
  padding: var(--s-5);
}
.hf-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--s-3);
}
.hf-title {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: var(--track-title);
}
.hf-head .icon-btn {
  margin-block-start: -0.4rem;
  margin-inline-end: -0.5rem;
  color: var(--fg-muted);
}
.hf-sub {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.hf-choices {
  display: grid;
  margin: var(--s-4) 0 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  overflow: hidden;
}
.hf-choices li + li {
  border-top: 1px solid var(--line);
}
.hf-choice {
  display: block;
  width: 100%;
  min-height: 2.75rem;
  padding: var(--s-2) var(--s-3);
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.hf-choice:hover {
  background: var(--bg-sunk);
}
.hf-choice:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
.hf-detail-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--s-2);
}
.hf-saved {
  min-height: 1.2em;
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
}
.hf-thanks:focus {
  outline: none;
}
.hf-detail {
  margin-top: var(--s-4);
}
.hf-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--s-2);
  margin-top: var(--s-4);
}
.hf-thanks {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  color: var(--ok);
}
@media (prefers-reduced-motion: reduce) {
  .hf[open] {
    animation: none;
  }
}
</style>
