<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import type { BlocklistEntryDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';
import { dayMonth } from '../InboxUtils';
import { blockConfirmation, blockTypeLabel, blockTypes, validateBlock, type BlockType } from './adminRules';
import { useAdminAction } from './useAdminAction';

/** 03 Blocklist: block an email, domain or IP, and lift entries (suspended users show here too). */
const blocklist = ref<BlocklistEntryDto[]>([]);
const blocklistLoading = ref(true);
const blocklistError = ref('');
const block = reactive({ type: 'email' as BlockType, value: '', reason: '', confirm: '' });

/**
 * A big mail provider's domain (gmail.com…) would refuse most honest traffic, and a site block on a shared
 * hosting suffix (github.io, co.uk…) covers every unrelated site under it, so the Worker only takes either
 * with the value typed out again. This shows how many forms it would cut off while that's being done.
 */
const confirmation = computed(() => blockConfirmation(block.type, block.value));
const confirmKey = computed(() => (confirmation.value ? `${confirmation.value.kind}:${confirmation.value.value}` : ''));
const impact = ref<{ forms: number; lists: number } | null>(null);
watch(confirmKey, async (key) => {
  block.confirm = '';
  impact.value = null;
  const c = confirmation.value;
  if (!c) return;
  try {
    const result = c.kind === 'mail' ? await api.blockImpact(c.value) : await api.siteBlockImpact(c.value);
    if (confirmKey.value === key) impact.value = result;
  } catch {
    // The count is a courtesy; the confirmation still works without it.
  }
});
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
  const needs = confirmation.value?.value;
  if (needs && block.confirm.trim().toLowerCase().replace(/^@/, '') !== needs) {
    blockError.value = `Type ${needs} in the confirmation box to block it.`;
    return document.getElementById('office-block-confirm')?.focus();
  }
  // Say what was stored: a dotted Gmail address is stored as its inbox, a site as its bare hostname.
  const done = (stored: { value: string }) => (block.type === 'ip' ? 'Blocked that IP.' : `Blocked ${stored.value}.`);
  if (await run('block:add', () => api.addBlock({ ...block, confirm: needs ? block.confirm.trim().toLowerCase().replace(/^@/, '') : undefined }), done)) {
    block.value = '';
    block.reason = '';
    block.confirm = '';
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
          class="input"
          :class="{ mono: block.type === 'ip' }"
          autocomplete="off"
          spellcheck="false"
          :placeholder="blockTypes.find((t) => t.value === block.type)?.placeholder"
          :aria-invalid="blockError ? 'true' : undefined"
          :aria-describedby="blockError ? 'office-block-err' : ['ip', 'site', 'email'].includes(block.type) ? 'office-block-hint' : undefined"
        />
        <p v-if="blockError" id="office-block-err" class="field-error"><Icon name="alert" :size="14" /> {{ blockError }}</p>
        <p v-else-if="block.type === 'ip'" id="office-block-hint" class="field-hint">Only its hash is stored, the same way submissions store IPs.</p>
        <p v-else-if="block.type === 'site'" id="office-block-hint" class="field-hint">
          Refuses submissions to forms and sign-ups to lists whose Origin or Referer is this host or a subdomain of it. Browsers send those
          honestly; scripts can fake or omit them, so this stops a form or list embedded on that site, not a determined attacker.
        </p>
        <p v-else-if="block.type === 'email'" id="office-block-hint" class="field-hint">
          Also covers its +tags, on any domain, though on a few mail hosts a +tag is a separate mailbox of its own. A Gmail address is stored as its inbox (kim.lee@gmail.com as kimlee@gmail.com), so it covers every dotted spelling too.
        </p>
      </div>
      <div v-if="confirmation" class="field office-big" role="group" aria-labelledby="office-big-title">
        <template v-if="confirmation.kind === 'mail'">
          <p id="office-big-title" class="office-big-title"><Icon name="alert" :size="16" /> {{ confirmation.value }} is a big mail provider</p>
          <p class="field-hint">
            Blocking it cuts off
            <template v-if="impact">
              {{ impact.forms.toLocaleString('en-GB') }} no-account {{ impact.forms === 1 ? 'form' : 'forms' }}<template v-if="impact.lists"> and {{ impact.lists.toLocaleString('en-GB') }} no-account {{ impact.lists === 1 ? 'list' : 'lists' }}</template> on it
            </template>
            <template v-else>every no-account form and list on it</template>, and refuses every visitor who gives a {{ confirmation.value }} address on any form or list. Block one
            inbox, IP hash or site instead if you can.
          </p>
        </template>
        <template v-else>
          <p id="office-big-title" class="office-big-title"><Icon name="alert" :size="16" /> {{ confirmation.value }} is shared by many sites</p>
          <p class="field-hint">
            Blocking it refuses submissions and sign-ups from every site on it, not one.
            <template v-if="impact">
              {{ impact.forms.toLocaleString('en-GB') }} {{ impact.forms === 1 ? 'form' : 'forms' }} got a submission<template v-if="impact.lists">
                and {{ impact.lists.toLocaleString('en-GB') }} {{ impact.lists === 1 ? 'list' : 'lists' }} got a sign-up</template> from there in the last 7 days.
            </template>
            Block the one site (like name.{{ confirmation.value }}) instead if you can.
          </p>
        </template>
        <label class="field-label" for="office-block-confirm">Type {{ confirmation.value }} to confirm</label>
        <input id="office-block-confirm" v-model="block.confirm" class="input" autocomplete="off" spellcheck="false" autocapitalize="off" />
      </div>
      <div class="field office-reason">
        <label class="field-label" for="office-block-reason">Reason <span class="muted">(optional)</span></label>
        <input id="office-block-reason" v-model="block.reason" class="input" maxlength="200" autocomplete="off" />
      </div>
      <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="busy['block:add'] ? 'true' : undefined"><Icon name="plus" :size="16" /> Add to blocklist</button>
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
            <td class="office-value" :class="{ mono: e.type === 'ip_hash' || e.type === 'user' }">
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
.office-blockform > .office-reason {
  grid-column: 1 / -1;
}
.office-big {
  grid-column: 1 / -1;
  padding: var(--s-3);
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  background: var(--pale);
}
.office-big-title {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 600;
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
