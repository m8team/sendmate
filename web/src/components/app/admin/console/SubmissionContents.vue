<script setup lang="ts">
/**
 * What a visitor wrote, for an admin. Collapsed it's one line: the start of the values, so a flood of
 * "Test SM8" is plain at a glance. Expanded it lists every field and the special `_fields`, with
 * uploads by name and size only. Every value is text in a text node (never HTML, never a link), and
 * takes its direction from its own words like other text people wrote. Values of fields that ask for a
 * password or card number stay hidden until "Show" is tapped, and are never in the one-line preview.
 */
import { computed, ref } from 'vue';
import type { AdminFieldValue, AdminSubmissionContents } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { formatBytes } from '../../../../lib/api/adapters';
import { friendlyError } from '../../../../lib/api/errors';

const props = defineProps<{ id: string; contents: AdminSubmissionContents }>();

const open = ref(false);
const full = ref<AdminSubmissionContents | null>(null);
const revealed = ref<Record<string, string>>({});
const busy = ref('');
const error = ref('');

const shown = computed(() => full.value ?? props.contents);
const cut = computed(() => !full.value && (props.contents.omittedFields > 0 || props.contents.fields.some((f) => f.truncated) || props.contents.special.some((f) => f.truncated)));
const sensitiveCount = computed(() => props.contents.fields.filter((f) => f.sensitive).length);
const summary = computed(() => {
  const n = props.contents.fields.length + props.contents.omittedFields;
  const parts = [`${n} field${n === 1 ? '' : 's'}`];
  if (sensitiveCount.value) parts.push(`${sensitiveCount.value} hidden`);
  if (props.contents.files.length) parts.push(`${props.contents.files.length} file${props.contents.files.length === 1 ? '' : 's'}`);
  return parts.join(' · ');
});

async function fetchFull(reveal: boolean, key: string) {
  // One request at a time: a second tap, on this button or another, would only fetch the same thing again.
  if (busy.value) return;
  busy.value = key;
  error.value = '';
  try {
    const data = await api.adminSubmissionContents(props.id, reveal);
    if (reveal) {
      for (const f of data.fields) if (f.sensitive && f.value !== null) revealed.value[f.name] = f.value;
    } else full.value = data;
  } catch (err) {
    error.value = friendlyError(err);
  } finally {
    busy.value = '';
  }
}

const valueOf = (f: AdminFieldValue) => (f.sensitive ? (revealed.value[f.name] ?? null) : f.value);
</script>

<template>
  <div class="sc" :class="{ 'is-open': open }">
    <button type="button" class="sc-toggle" :aria-expanded="open" @click="open = !open">
      <Icon :name="open ? 'arrow-down' : 'arrow-right'" :size="14" />
      <span v-if="contents.preview" class="sc-preview" data-user-text>{{ contents.preview }}</span>
      <span v-else class="sc-preview muted">No text</span>
      <span class="sc-summary muted">{{ summary }}</span>
    </button>

    <div v-if="open" class="sc-body">
      <dl class="sc-fields">
        <div v-for="f in shown.fields" :key="f.name" class="sc-row">
          <dt class="mono">{{ f.name }}</dt>
          <dd>
            <template v-if="f.sensitive && valueOf(f) === null">
              <span class="sc-hidden"><Icon name="lock" :size="12" /> Hidden: asks for a password or card details · {{ f.length }} characters</span>
              <button type="button" class="btn btn-ghost btn-xs" :aria-disabled="busy === `reveal:${f.name}` ? 'true' : undefined" @click="fetchFull(true, `reveal:${f.name}`)">
                Show<span class="sr-only"> {{ f.name }}</span>
              </button>
            </template>
            <span v-else-if="valueOf(f)?.trim()" class="sc-val" :class="{ 'is-sensitive': f.sensitive }" data-user-text>{{ valueOf(f) }}<template v-if="f.truncated">…</template></span>
            <span v-else class="muted">Left blank</span>
          </dd>
        </div>
        <div v-for="f in shown.special" :key="`special-${f.name}`" class="sc-row">
          <dt class="mono">{{ f.name }}</dt>
          <dd><span class="sc-val" data-user-text>{{ f.value }}<template v-if="f.truncated">…</template></span></dd>
        </div>
        <div v-if="shown.files.length" class="sc-row">
          <dt>Files</dt>
          <dd>
            <ul role="list" class="sc-files">
              <li v-for="file in shown.files" :key="`${file.field}:${file.name}`">
                <span class="sc-val" data-user-text>{{ file.name }}</span> <span class="muted tabular">{{ formatBytes(file.size) }} · {{ file.field }}</span>
              </li>
            </ul>
            <p class="muted sc-note">Not downloadable from the admin.</p>
          </dd>
        </div>
      </dl>
      <p v-if="shown.omittedFields" class="muted sc-note">{{ shown.omittedFields }} more field{{ shown.omittedFields === 1 ? '' : 's' }} not listed.</p>
      <button v-if="cut" type="button" class="btn btn-outline btn-xs" :aria-disabled="busy === 'full' ? 'true' : undefined" @click="fetchFull(false, 'full')">
        Show everything
      </button>
      <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    </div>
  </div>
</template>

<style scoped>
.sc {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--r-2);
}
.sc-toggle {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 0.1rem var(--s-2);
  inline-size: 100%;
  min-height: 2.5rem;
  padding: var(--s-2) var(--s-3);
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.sc-toggle:hover {
  background: var(--bg-sunk);
}
.sc-preview {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--fs-sm);
}
.sc-summary {
  grid-column: 2;
  font-size: var(--fs-2xs);
}
.sc-body {
  display: grid;
  gap: var(--s-2);
  padding: 0 var(--s-3) var(--s-3);
  border-top: 1px solid var(--line);
}
.sc-fields {
  display: grid;
  gap: var(--s-3);
  padding-top: var(--s-3);
}
.sc-row {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
}
.sc-row dt {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}
.sc-row dd {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--s-1) var(--s-2);
  min-width: 0;
}
.sc-val {
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.5;
  font-size: var(--fs-sm);
}
.sc-val.is-sensitive {
  font-family: var(--font-mono);
  color: var(--warn);
}
.sc-hidden {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: var(--fs-xs);
  color: var(--warn);
}
.sc-files {
  display: grid;
  gap: 0.15rem;
}
.sc-note {
  font-size: var(--fs-2xs);
}
</style>
