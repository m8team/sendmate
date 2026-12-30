<script setup lang="ts">
/**
 * "Block…" on any row: opens a sheet listing what can be blocked from that row (its IP hash, owner
 * address, domain, site), each one tap away, with an optional reason. A bottom sheet on a phone,
 * a small dialog on a desktop.
 */
import { computed, ref, useId } from 'vue';
import Icon from '../../../ui/Icon.vue';
import { block, isBlocked, TARGET_LABELS, type BlockTarget } from './blocks';
import { ipShort } from './consoleRules';

const props = defineProps<{ targets: (BlockTarget | null | false | '' | undefined)[]; label?: string }>();
const dialog = ref<HTMLDialogElement | null>(null);
const reason = ref('');
const busy = ref('');
/** One sheet per row, so the reason field's id is unique to it. */
const reasonId = useId();
const list = computed(() => props.targets.filter((t): t is BlockTarget => Boolean(t && t.value)));
const shown = (t: BlockTarget) => (t.type === 'ip_hash' ? `${ipShort(t.value)}…` : t.value);

function open() {
  reason.value = '';
  dialog.value?.showModal();
}
async function run(t: BlockTarget) {
  if (busy.value) return;
  busy.value = `${t.type}:${t.value}`;
  const ok = await block(t, reason.value);
  busy.value = '';
  if (ok) dialog.value?.close();
}
function onBackdrop(e: MouseEvent) {
  if (e.target === dialog.value) dialog.value?.close();
}
</script>

<template>
  <button v-if="list.length" type="button" class="btn btn-outline btn-xs" :aria-label="label === '' ? 'Block…' : undefined" :title="label === '' ? 'Block…' : undefined" @click="open"><Icon name="lock" :size="14" /> {{ label ?? 'Block' }}</button>
  <dialog ref="dialog" class="sheet" aria-label="Block" @click="onBackdrop">
    <div class="sheet-inner">
      <header class="sheet-head">
        <h2 class="sheet-title">Block</h2>
        <button type="button" class="icon-btn" aria-label="Close" @click="dialog?.close()"><Icon name="x" :size="16" /></button>
      </header>
      <ul role="list" class="sheet-list">
        <li v-for="t in list" :key="`${t.type}:${t.value}`" class="sheet-row">
          <span class="sheet-what">
            <span class="sheet-type">{{ t.label ?? TARGET_LABELS[t.type] }}</span>
            <span :class="['sheet-value', { mono: t.type === 'ip_hash' }]">{{ shown(t) }}</span>
          </span>
          <span v-if="isBlocked(t.type, t.value)" class="tag tag-signal">Blocked</span>
          <button v-else type="button" class="btn btn-danger btn-sm" :aria-disabled="busy ? 'true' : undefined" @click="run(t)">
            Block<span class="sr-only"> {{ TARGET_LABELS[t.type] }} {{ t.value }}</span>
          </button>
        </li>
      </ul>
      <div class="field">
        <label class="field-label" :for="reasonId">Reason <span class="muted">(optional)</span></label>
        <input :id="reasonId" v-model="reason" class="input" maxlength="200" autocomplete="off" placeholder="plus-alias flood, 19 Dec" />
      </div>
      <p class="sheet-note">
        Blocks refuse new submissions and sign-ups; they don’t touch what’s stored. An email block covers its +tags on any domain, though on a few mail hosts a +tag is a separate mailbox. A website block matches the
        Origin and Referer headers, which browsers send honestly but scripts can fake or leave out, so it stops a form or list on that site, not a
        determined attacker.
      </p>
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  inset: 0;
  margin: auto;
  width: min(28rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  background: var(--bg-raised);
  color: var(--fg);
}
.sheet::backdrop {
  background: color-mix(in srgb, var(--inv-bg) 55%, transparent);
}
.sheet-inner {
  display: grid;
  gap: var(--s-4);
  padding: var(--s-4);
}
.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.sheet-title {
  font-size: var(--fs-h4);
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.sheet-list {
  display: grid;
  border-top: 1px solid var(--line);
}
.sheet-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
  min-height: 3rem;
  padding: var(--s-2) 0;
  border-bottom: 1px solid var(--line);
}
.sheet-what {
  display: grid;
  min-width: 0;
}
.sheet-type {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.sheet-value {
  font-size: var(--fs-xs);
  overflow-wrap: anywhere;
}
.sheet-note {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
/* On a phone the sheet comes up from the bottom, within reach of a thumb. */
@media (max-width: 600px) {
  .sheet {
    margin: auto 0 0;
    width: 100vw;
    max-width: 100vw;
    border-radius: var(--r-3) var(--r-3) 0 0;
    border-bottom: 0;
  }
}
</style>
