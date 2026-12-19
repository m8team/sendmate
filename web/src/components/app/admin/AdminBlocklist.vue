<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { BlocklistEntryDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { dayMonth } from '../InboxUtils';
import { blockTypeLabel, blockTypes, validateBlock, type BlockType } from './adminRules';
import { useAdminAction } from './useAdminAction';

/** 03 Blocklist: block an email, domain or IP, and lift entries (suspended users show here too). */
const blocklist = ref<BlocklistEntryDto[]>([]);
const blocklistLoading = ref(true);
const blocklistError = ref('');
const block = reactive({ type: 'email' as BlockType, value: '', reason: '' });
const blockError = ref('');
const { busy, run } = useAdminAction();

async function load() {
  blocklistLoading.value = true;
  blocklistError.value = '';
  try {
    blocklist.value = await api.blocklist();
  } catch (err) {
    blocklistError.value = friendlyError(err);
  } finally {
    blocklistLoading.value = false;
  }
}

async function addBlock() {
  blockError.value = validateBlock(block.type, block.value);
  if (blockError.value) return document.getElementById('office-block-value')?.focus();
  const label = block.type === 'ip' ? 'that IP' : block.value.trim();
  if (await run('block:add', () => api.addBlock({ ...block }), `Blocked ${label}.`)) {
    block.value = '';
    block.reason = '';
    load();
  }
}

async function removeBlock(e: BlocklistEntryDto) {
  if (await run(`block:${e.type}:${e.value}`, () => api.removeBlock(e), 'Removed from the blocklist.')) {
    blocklist.value = blocklist.value.filter((x) => !(x.type === e.type && x.value === e.value));
  }
}

onMounted(load);
/** Suspending a user adds them to the list, so the page reloads it. */
defineExpose({ load });
</script>

<template>
  <section class="office-section" aria-labelledby="office-block">
    <div class="office-bar">
      <h2 id="office-block" class="office-title">Blocklist</h2>
    </div>

    <form class="office-panel office-blockform" novalidate @submit.prevent="addBlock">
      <div class="field">
        <label class="field-label" for="office-block-type">Block</label>
        <select id="office-block-type" v-model="block.type" class="select">
          <option v-for="t in blockTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
        </select>
      </div>
      <div class="field">
        <label class="field-label" for="office-block-value">Value</label>
        <input
          id="office-block-value"
          v-model="block.value"
          class="input mono"
          autocomplete="off"
          spellcheck="false"
          :placeholder="blockTypes.find((t) => t.value === block.type)?.placeholder"
          :aria-invalid="blockError ? 'true' : undefined"
          :aria-describedby="blockError ? 'office-block-err' : ['ip', 'site', 'email'].includes(block.type) ? 'office-block-hint' : undefined"
        />
        <p v-if="blockError" id="office-block-err" class="field-error"><Icon name="alert" :size="14" /> {{ blockError }}</p>
        <p v-else-if="block.type === 'ip'" id="office-block-hint" class="field-hint">Only its hash is stored, the same way submissions store IPs.</p>
        <p v-else-if="block.type === 'site'" id="office-block-hint" class="field-hint">
          Refuses submissions whose Origin or Referer is this host or a subdomain of it. Browsers send those honestly; scripts can fake or
          omit them, so this stops a form embedded on that site, not a determined attacker.
        </p>
        <p v-else-if="block.type === 'email'" id="office-block-hint" class="field-hint">Also covers its +tags, and for Gmail its dotted spellings.</p>
      </div>
      <div class="field">
        <label class="field-label" for="office-block-reason">Reason <span class="muted">(optional)</span></label>
        <input id="office-block-reason" v-model="block.reason" class="input" maxlength="200" autocomplete="off" />
      </div>
      <button type="submit" class="btn btn-signal btn-sm" :aria-disabled="busy['block:add'] ? 'true' : undefined"><Icon name="plus" :size="16" /> Add to blocklist</button>
    </form>

    <div v-if="blocklistLoading" class="skel" style="height: 5rem" aria-hidden="true"></div>
    <p v-else-if="blocklistError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ blocklistError }}</p>
    <p v-else-if="!blocklist.length" class="office-empty">Nobody’s blocked.</p>
    <div v-else class="table-wrap office-table">
      <table class="table">
        <caption class="sr-only">Blocklist</caption>
        <thead>
          <tr>
            <th scope="col">Value</th>
            <th scope="col">Type</th>
            <th scope="col">Reason</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in blocklist" :key="`${e.type}:${e.value}`">
            <td class="mono office-value">
              <a v-if="e.type === 'user'" :href="`/app/admin/user?id=${encodeURIComponent(e.value)}`">{{ e.value }}</a>
              <template v-else>{{ e.value }}</template>
            </td>
            <td><span class="tag tag-plain">{{ blockTypeLabel[e.type] }}</span></td>
            <td>
              {{ e.reason ?? '—' }}<br /><span class="muted small">{{ dayMonth(e.createdAt) }}</span>
            </td>
            <td class="num">
              <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="busy[`block:${e.type}:${e.value}`] ? 'true' : undefined" @click="removeBlock(e)">
                <Icon name="trash" :size="14" /> {{ e.type === 'user' ? 'Unsuspend' : 'Remove' }}<span class="sr-only"> {{ e.value }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
.office-blockform {
  grid-template-columns: 11rem minmax(0, 1fr);
  align-items: start;
}
.office-blockform > .field:nth-child(3) {
  grid-column: 1 / -1;
}
.office-blockform > .btn {
  justify-self: start;
}
.small {
  font-size: var(--fs-2xs);
}
@media (max-width: 900px) {
  .office-blockform {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* On a phone each entry becomes a small card: the value on its own line, then type, reason and the button. */
@media (max-width: 640px) {
  .office-table thead {
    display: none;
  }
  .office-table :is(table, tbody, tr, td) {
    display: block;
  }
  .office-table tr {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--s-1) var(--s-3);
    padding: var(--s-3) 0;
    border-bottom: 1px solid var(--line);
  }
  .office-table td {
    padding: 0;
    border: 0;
  }
  .office-table td:first-child {
    grid-column: 1 / -1;
  }
}
</style>
