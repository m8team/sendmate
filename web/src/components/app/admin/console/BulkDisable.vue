<script setup lang="ts">
/**
 * The bulk action for an attack: disable every no-account form that's still unconfirmed and matches
 * the live page's filters. It previews first (how many, and how many it leaves alone because they're
 * confirmed or in an account), asks for a reason, then disables 500 per request until none are left.
 */
import { computed, ref, watch } from 'vue';
import type { ActivityFilters, BulkDisablePreviewDto } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { toast } from '../../../../lib/toast';

const props = defineProps<{ filters: ActivityFilters }>();
/** "2 confirmed, 1 in an account, 111 already disabled": the matches the action won't touch, and why. */
const leftAlone = computed(() => {
  const p = preview.value;
  if (!p) return '';
  const n = (v: number) => v.toLocaleString('en-GB');
  return [p.confirmed && `${n(p.confirmed)} confirmed`, p.inAccount && `${n(p.inAccount)} in an account`, p.disabled && `${n(p.disabled)} already disabled`].filter(Boolean).join(', ');
});
const emit = defineEmits<{ done: [] }>();
const preview = ref<BulkDisablePreviewDto | null>(null);
const error = ref('');
const confirming = ref(false);
const reason = ref('');
const running = ref(false);
const progress = ref(0);

async function load() {
  error.value = '';
  preview.value = null;
  confirming.value = false;
  try {
    preview.value = await api.bulkPreview(props.filters);
  } catch (err) {
    error.value = friendlyError(err);
  }
}

async function run() {
  if (running.value) return;
  if (!reason.value.trim()) {
    error.value = 'Say why. It’s stored on each form and list.';
    return;
  }
  running.value = true;
  progress.value = 0;
  error.value = '';
  try {
    // Each request disables up to 500; 40 rounds is 20,000 forms, far past anything seen so far.
    for (let round = 0; round < 40; round++) {
      const result = await api.bulkDisable(props.filters, reason.value);
      progress.value += result.disabled;
      if (!result.more || result.disabled === 0) break;
    }
    toast(`Disabled ${progress.value.toLocaleString('en-GB')} ${progress.value === 1 ? 'form or list' : 'forms and lists'}.`, 4000);
    reason.value = '';
    emit('done');
    await load();
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    running.value = false;
  }
}

watch(() => JSON.stringify(props.filters), load, { immediate: true });
</script>

<template>
  <section class="bk" :class="{ 'is-empty': preview && !preview.matching }" aria-labelledby="bk-title">
    <div class="bk-main">
      <h2 id="bk-title" class="bk-title"><Icon name="zap" :size="16" /> Disable matching unconfirmed forms and lists</h2>
      <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
      <p v-else-if="!preview" class="muted bk-text">Counting…</p>
      <p v-else class="bk-text">
        <b>{{ preview.matching.toLocaleString('en-GB') }}{{ preview.capped ? '+' : '' }}</b>
        no-account {{ preview.matching === 1 ? (preview.matchingLists ? 'list' : 'form') : 'forms and lists' }} still waiting for confirmation
        {{ preview.matching === 1 ? 'matches' : 'match' }} these filters<template v-if="preview.matching > 1">: {{ (preview.matching - preview.matchingLists).toLocaleString('en-GB') }} form{{ preview.matching - preview.matchingLists === 1 ? '' : 's' }}, {{ preview.matchingLists.toLocaleString('en-GB') }} list{{ preview.matchingLists === 1 ? '' : 's' }}</template>.
        <template v-if="leftAlone">Left alone: {{ leftAlone }}.</template>
      </p>
      <p v-if="preview?.sample.length" class="bk-sample">
        {{ preview.sample.slice(0, 5).map((f) => f.owner).join(', ') }}<template v-if="preview.matching > 5">, …</template>
      </p>
    </div>
    <form v-if="confirming && preview?.matching" class="bk-confirm" novalidate @submit.prevent="run">
      <label class="field-label" for="bk-reason">Reason</label>
      <input id="bk-reason" v-model="reason" class="input" maxlength="190" placeholder="plus-alias flood, 19 Dec" />
      <div class="cluster">
        <button type="button" class="btn btn-ghost btn-sm" @click="confirming = false">Cancel</button>
        <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="running ? 'true' : undefined">
          {{ running ? `Disabled ${progress}…` : `Disable ${preview.matching.toLocaleString('en-GB')}` }}
        </button>
      </div>
    </form>
    <button v-else-if="preview?.matching" type="button" class="btn btn-danger btn-sm" @click="confirming = true">Disable {{ preview.matching.toLocaleString('en-GB') }}…</button>
  </section>
</template>

<style scoped>
.bk {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--s-3) var(--s-5);
  align-items: start;
  padding: var(--s-3) var(--s-4);
  border: 1px solid var(--signal);
  border-radius: var(--r-3);
  background: var(--signal-wash);
}
/* Nothing left to disable: no longer a call to action. */
.bk.is-empty {
  border-color: var(--line);
  background: none;
}
.bk-main {
  display: grid;
  gap: var(--s-1);
}
.bk-title {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  font-size: var(--fs-h4);
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.bk-text {
  font-size: var(--fs-xs);
}
.bk-sample {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}
.bk-confirm {
  display: grid;
  gap: var(--s-2);
  width: min(20rem, 100%);
}
@media (max-width: 640px) {
  .bk {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
