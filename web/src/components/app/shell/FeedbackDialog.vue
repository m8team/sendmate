<script setup lang="ts">
/**
 * "Send feedback" at the bottom of the rail, and its dialog: a bug report or a feature request, posted to
 * a sendm8 form (site.feedbackEndpoint). Mounted client-side only, because whether it's offered depends on
 * the address the dashboard is served from (feedback.ts).
 *
 * "Need more?" beside a limit (NeedMore.vue) opens the same dialog with two questions of its own instead:
 * what they need, and what they'd pay for it. What's typed there is kept apart from the feedback message.
 *
 * Everything posted is listed under "What's sent", built from the payload itself. Closing the dialog
 * keeps what was typed; only sending it clears the message.
 */
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { loadMe } from '../../../lib/api/store';
import { intlLocale, locale, t } from '../../../i18n';
import {
  FEEDBACK_MESSAGE_MAX,
  NEED_MORE,
  feedbackEndpoint,
  feedbackPage,
  feedbackPayload,
  sendFeedback,
  type FeedbackFailure,
  type FeedbackKind,
  type FeedbackPayload,
  type NeedMoreDetail,
} from './feedback';

// It renders a fragment (the entry and its dialog), so Astro's scoping attribute has nowhere to go.
defineOptions({ inheritAttrs: false });
const props = defineProps<{ configured: string }>();

const f = t.shell.feedback;
const more = t.shell.needMore;
const endpoint = feedbackEndpoint(props.configured, location.origin);

const dialog = ref<HTMLDialogElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const thanks = ref<HTMLElement | null>(null);
/** Opened by "Need more?", not the rail's own entry. */
const needMore = ref(false);
const kind = ref<Exclude<FeedbackKind, 'more'>>('bug');
const feedback = ref('');
const need = ref('');
const wouldPay = ref('');
/** Where focus goes back to: the entry in the rail, or the "Need more?" that opened it. */
let opener: HTMLElement | null = null;
const email = ref<string | null>(null);
const includeEmail = ref(true);
const page = ref('');
const state = ref<'idle' | 'sending' | 'sent'>('idle');
const failure = ref<FeedbackFailure | null>(null);
/** The address the last one went with, for the thank-you. */
const sentTo = ref<string | null>(null);

const KINDS: { value: Exclude<FeedbackKind, 'more'>; label: string }[] = [
  { value: 'bug', label: f.bug },
  { value: 'feature', label: f.feature },
];

/** A label for every field that can be posted: the type makes a new field without one fail to compile. */
const LABELS: Record<keyof FeedbackPayload, string> = {
  kind: f.fields.kind,
  message: f.fields.message,
  would_pay: more.wouldPay,
  _subject: f.fields.subject,
  _replyto: f.fields.replyTo,
  page: f.fields.page,
  language: f.fields.language,
  browser: f.fields.browser,
};

/**
 * The address inside a right-to-left sentence keeps its own direction (Unicode first-strong isolate), so
 * the full stop after it stays at the end of the sentence instead of jumping in front of the address.
 */
const isolate = (text: string) => `\u2068${text}\u2069`;

const replyTo = computed(() => (includeEmail.value && email.value ? email.value : null));
/** The box on screen: their need, or the bug or feature. */
const message = computed({
  get: () => (needMore.value ? need.value : feedback.value),
  set: (text: string) => {
    (needMore.value ? need : feedback).value = text;
  },
});
const copy = computed(() => {
  if (needMore.value) return { title: more.title, sub: more.sub, label: more.needLabel, hint: more.needHint };
  const bug = kind.value === 'bug';
  return { title: f.title, sub: f.sub, label: bug ? f.bugLabel : f.featureLabel, hint: bug ? f.bugHint : f.featureHint };
});
const payload = computed(() =>
  feedbackPayload({
    kind: needMore.value ? 'more' : kind.value,
    message: message.value,
    wouldPay: wouldPay.value,
    replyTo: replyTo.value,
    context: { page: page.value, language: locale, browser: navigator.userAgent },
  }),
);
const rows = computed(() => (Object.keys(payload.value) as (keyof FeedbackPayload)[]).map((key) => ({ key, label: LABELS[key], value: payload.value[key] ?? '' })));

const empty = computed(() => !message.value.trim());
/** Shown once they're close to the limit, so it doesn't nag below it. */
const count = computed(() => {
  const n = message.value.length;
  if (n < FEEDBACK_MESSAGE_MAX * 0.9) return null;
  const num = new Intl.NumberFormat(intlLocale);
  return `${num.format(n)} / ${num.format(FEEDBACK_MESSAGE_MAX)}`;
});

async function open(forMore = false, from: HTMLElement | null = trigger.value) {
  needMore.value = forMore;
  opener = from;
  page.value = feedbackPage(location.pathname);
  failure.value = null;
  if (state.value === 'sent') state.value = 'idle';
  // Already loaded by the rail, so this answers at once; without it they simply can't be replied to.
  email.value = await loadMe().then(
    (me) => me.user.email || null,
    () => null,
  );
  dialog.value?.showModal();
  await nextTick();
  dialog.value?.querySelector<HTMLElement>(forMore ? '#fb-message' : 'input[name="fb-kind"]:checked')?.focus();
}

const onNeedMore = (e: Event) => {
  if (!dialog.value?.open) open(true, (e as CustomEvent<NeedMoreDetail>).detail.opener);
};

async function send() {
  if (state.value === 'sending' || empty.value || !endpoint) return;
  state.value = 'sending';
  failure.value = null;
  const posted = payload.value;
  const result = await sendFeedback(endpoint, posted);
  if (!result.ok) {
    failure.value = result.failure;
    state.value = 'idle';
    return;
  }
  sentTo.value = posted._replyto ?? null;
  message.value = '';
  if (needMore.value) wouldPay.value = '';
  state.value = 'sent';
  // Focus the thank-you itself, so a screen reader reads it out; Close and Send another follow it.
  await nextTick();
  thanks.value?.focus();
}

async function another() {
  state.value = 'idle';
  await nextTick();
  dialog.value?.querySelector<HTMLTextAreaElement>('#fb-message')?.focus();
}

function close() {
  dialog.value?.close();
}

/** Escape, the ×, Cancel, Close and the backdrop all end here: focus goes back to what opened it. */
function onClose() {
  (opener?.isConnected ? opener : trigger.value)?.focus();
}

/** A click on the backdrop lands on the dialog element itself. */
function onBackdrop(e: MouseEvent) {
  if (e.target === dialog.value) close();
}

/**
 * The rail is carried across page changes, so a Back press with the dialog open would carry an open,
 * no-longer-modal dialog into the next page. Close it first.
 */
const beforeSwap = () => dialog.value?.open && close();
document.addEventListener('astro:before-swap', beforeSwap);
window.addEventListener(NEED_MORE, onNeedMore);
onBeforeUnmount(() => {
  document.removeEventListener('astro:before-swap', beforeSwap);
  window.removeEventListener(NEED_MORE, onNeedMore);
});
</script>

<template>
  <template v-if="endpoint">
    <button ref="trigger" type="button" class="fb-open" aria-haspopup="dialog" @click="open()">
      <Icon name="flag" :size="16" /> <span>{{ f.open }}</span>
    </button>

    <!-- Escape closes the dialog; .stop keeps it from also closing the phone drawer behind it. -->
    <dialog ref="dialog" class="fb" aria-labelledby="fb-title" @close="onClose" @click="onBackdrop" @keydown.esc.stop>
      <div v-if="state === 'sent'" class="fb-inner">
        <header class="fb-head">
          <h2 id="fb-title" class="fb-title">{{ copy.title }}</h2>
          <button type="button" class="icon-btn" :aria-label="t.common.close" @click="close"><Icon name="x" :size="16" /></button>
        </header>
        <div ref="thanks" role="status" class="fb-done" tabindex="-1">
          <p class="fb-thanks"><Icon name="check" :size="16" /> {{ f.sent }}</p>
          <p v-if="sentTo" class="fb-sub">{{ f.replyTo({ email: isolate(sentTo) }) }}</p>
        </div>
        <footer class="fb-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="another">{{ f.another }}</button>
          <button type="button" class="btn btn-signal btn-sm" @click="close">{{ t.common.close }}</button>
        </footer>
      </div>

      <form v-else class="fb-inner" novalidate @submit.prevent="send">
        <header class="fb-head">
          <h2 id="fb-title" class="fb-title">{{ copy.title }}</h2>
          <button type="button" class="icon-btn" :aria-label="t.common.close" @click="close"><Icon name="x" :size="16" /></button>
        </header>
        <p class="fb-sub">{{ copy.sub }}</p>

        <fieldset v-if="!needMore" class="fb-kinds">
          <legend class="sr-only">{{ f.kindLabel }}</legend>
          <label v-for="k in KINDS" :key="k.value" class="fb-kind">
            <input v-model="kind" type="radio" name="fb-kind" class="check" :value="k.value" />
            <span>{{ k.label }}</span>
          </label>
        </fieldset>

        <div class="field fb-field">
          <label class="field-label" for="fb-message">{{ copy.label }}</label>
          <p id="fb-hint" class="field-hint">{{ copy.hint }}</p>
          <textarea
            id="fb-message"
            v-model="message"
            class="textarea"
            :rows="needMore ? 3 : 5"
            required
            dir="auto"
            :maxlength="FEEDBACK_MESSAGE_MAX"
            aria-describedby="fb-hint"
            :readonly="state === 'sending'"
          ></textarea>
          <p v-if="count" class="fb-count tabular">{{ count }}</p>
        </div>

        <div v-if="needMore" class="field fb-field">
          <label class="field-label" for="fb-pay">{{ more.payLabel }}</label>
          <p id="fb-pay-hint" class="field-hint">{{ more.payHint }}</p>
          <input id="fb-pay" v-model="wouldPay" class="input" dir="auto" maxlength="200" autocomplete="off" aria-describedby="fb-pay-hint" :readonly="state === 'sending'" />
        </div>

        <div v-if="email" class="fb-reply">
          <label class="fb-check">
            <input v-model="includeEmail" type="checkbox" class="check" aria-describedby="fb-reply-note" />
            <span>{{ f.replyLabel }}</span>
          </label>
          <p id="fb-reply-note" class="field-hint">{{ includeEmail ? f.replyTo({ email: isolate(email) }) : f.noReply }}</p>
        </div>

        <details class="fb-sent">
          <summary>{{ f.whatsSent }}</summary>
          <dl>
            <div v-for="row in rows" :key="row.key" class="fb-row">
              <dt>{{ row.label }}</dt>
              <dd :class="{ 'fb-message-value': row.key === 'message' }"><bdi>{{ row.value || '–' }}</bdi></dd>
            </div>
          </dl>
          <p class="field-hint">{{ f.alsoRecorded }}</p>
        </details>

        <p v-if="failure" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ f.failed[failure] }} {{ f.kept }}</p>

        <footer class="fb-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="close">{{ t.common.cancel }}</button>
          <button type="submit" class="btn btn-signal btn-sm" :aria-disabled="state === 'sending' || empty ? 'true' : undefined">
            {{ state === 'sending' ? f.sending : f.send }}
          </button>
        </footer>
      </form>
    </dialog>
  </template>
</template>

<style scoped>
/* The entry matches the rail's language menu and Sign out (AppRail.astro, LanguagePicker.astro). */
.fb-open {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  min-height: 2rem;
  padding: 0.3rem 0.6rem;
  border: 0;
  border-radius: var(--r-2);
  background: transparent;
  color: var(--fg-muted);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 500;
  text-align: start;
  cursor: pointer;
}
.fb-open:hover {
  background: var(--bg);
  color: var(--fg);
}
.fb {
  /* The global reset zeroes dialog margins; put the browser's centring back. */
  inset: 0;
  margin: auto;
  width: min(28rem, calc(100vw - 2rem));
  height: fit-content;
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  background: var(--bg-raised);
  color: var(--fg);
  box-shadow: 0 16px 48px rgb(0 0 0 / 0.28);
}
.fb::backdrop {
  background: color-mix(in srgb, var(--ink-900) 45%, transparent);
}
.fb[open] {
  animation: fb-in var(--dur-3) var(--ease-out);
}
@keyframes fb-in {
  from {
    transform: translateY(6px);
    opacity: 0;
  }
}
.fb-inner {
  padding: var(--s-4);
}
.fb-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--s-3);
}
.fb-title {
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
}
.fb-head .icon-btn {
  margin-block-start: -0.25rem;
  margin-inline-end: -0.25rem;
  color: var(--fg-muted);
}
.fb-sub {
  margin-top: var(--s-1);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.fb-kinds {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  margin: var(--s-4) 0 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  overflow: hidden;
}
.fb-kind {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-3);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.fb-kind + .fb-kind {
  border-inline-start: 1px solid var(--line);
}
.fb-kind:hover,
.fb-kind:has(input:checked) {
  background: var(--bg-sunk);
}
.fb-field {
  margin-top: var(--s-4);
  gap: var(--s-1);
}
.fb-field .textarea,
.fb-field .input {
  margin-top: var(--s-1);
}
.fb-field .textarea {
  resize: vertical;
}
.fb-count {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  text-align: end;
}
.fb-reply {
  display: grid;
  gap: var(--s-1);
  margin-top: var(--s-3);
}
.fb-check {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.fb-reply .field-hint {
  padding-inline-start: calc(1rem + var(--s-2));
  overflow-wrap: anywhere;
}
.fb-sent {
  margin-top: var(--s-3);
  font-size: var(--fs-xs);
}
.fb-sent summary {
  width: fit-content;
  color: var(--fg-muted);
  cursor: pointer;
}
.fb-sent summary:hover {
  color: var(--fg);
}
.fb-sent dl {
  display: grid;
  margin-top: var(--s-2);
  border: 1px solid var(--line);
  border-radius: var(--r-2);
}
.fb-row {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr);
  gap: var(--s-2);
  padding: var(--s-1) var(--s-2);
}
.fb-row + .fb-row {
  border-top: 1px solid var(--line);
}
.fb-row dt {
  color: var(--fg-muted);
}
.fb-row dd {
  margin: 0;
  font-family: var(--font-mono);
  overflow-wrap: anywhere;
}
.fb-message-value {
  max-height: 4.5em;
  overflow-y: auto;
  white-space: pre-wrap;
}
.fb-sent .field-hint {
  margin-top: var(--s-2);
}
.fb .field-error {
  margin-top: var(--s-3);
}
.fb-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--s-2);
  margin-top: var(--s-4);
}
.fb-done {
  margin-top: var(--s-3);
}
.fb-done:focus {
  outline: none;
}
.fb-thanks {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  color: var(--ok);
}
@media (prefers-reduced-motion: reduce) {
  .fb[open] {
    animation: none;
  }
}
</style>
