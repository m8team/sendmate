<script setup lang="ts">
import { computed, ref } from 'vue';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { toForm } from '../../../lib/api/adapters';
import { friendlyError } from '../../../lib/api/errors';
import { announceFormsChanged, forgetForm } from '../../../lib/api/index';
import { download, exportAll, exportFilename } from '../../../lib/api/export';
import { toast } from '../../../lib/toast';
import { dangerWords, escapeHtml, formatCount, pauseDescription, statusLocked as isLocked, statusTag } from './settingsHelpers';
import { t } from '../../../i18n';
import { useFormSettings } from './useFormSettings';

const { current, status, savedName, chans, deleted, onFormUpdated, isList } = useFormSettings();
/** "Pause form" or "Pause sign-ups": the rest of the panel words a list the way it words a form. */
const words = dangerWords(current.value.kind);

const statusBusy = ref(false);
const statusLocked = computed(() => isLocked(status.value));
const tag = computed(() => statusTag(status.value, current.value.kind));

async function togglePause() {
  if (statusBusy.value || statusLocked.value) return;
  const next = status.value === 'paused' ? 'active' : 'paused';
  statusBusy.value = true;
  try {
    const dto = await api.updateForm(current.value.id, { status: next });
    const fresh = toForm(dto, current.value.daily);
    current.value = { ...current.value, status: fresh.status };
    onFormUpdated({ ...fresh, name: current.value.name });
    announceFormsChanged();
    toast(next === 'active' ? words.resumed : words.paused);
  } catch (err) {
    const error = friendlyError(err);
    toast(next === 'active' ? t.settings.danger.resumeFailed({ error }) : t.settings.danger.pauseFailed({ error }));
  } finally {
    statusBusy.value = false;
  }
}

const exporting = ref<'csv' | 'json' | null>(null);
async function exportAs(kind: 'csv' | 'json') {
  if (exporting.value) return;
  exporting.value = kind;
  const format = kind.toUpperCase();
  toast(t.settings.danger.packing({ format }));
  try {
    const result = await exportAll(current.value.id, kind, 'all');
    download(exportFilename(current.value.name, 'all', kind), result.content, result.mime);
    toast(
      result.rows === null
        ? t.settings.danger.exported({ format })
        : t.settings.danger.exportedRows({ n: result.rows, count: formatCount(result.rows), format }),
    );
  } catch (err) {
    toast(t.settings.danger.exportFailed({ error: friendlyError(err) }));
  } finally {
    exporting.value = null;
  }
}

const total = computed(() => current.value.counts?.total);
const people = computed(() => ({ n: current.value.subscriberCount, count: formatCount(current.value.subscriberCount) }));
const totalCount = computed(() => (total.value === undefined ? '' : formatCount(total.value)));
const confirmName = ref('');
const deleting = ref(false);
const deleteError = ref('');
const canDelete = computed(() => confirmName.value.trim() === savedName.value);
const nameTag = computed(() => `<span class="del-name">${escapeHtml(savedName.value)}</span>`);

async function deleteForm() {
  if (!canDelete.value || deleting.value) return;
  deleting.value = true;
  deleteError.value = '';
  try {
    await api.deleteForm(current.value.id);
    forgetForm(current.value.id);
    announceFormsChanged();
    deleted.value = true;
    const back = isList ? '/app/lists' : '/app';
    window.setTimeout(() => (window.location.href = back), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1800);
  } catch (err) {
    deleteError.value = friendlyError(err);
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <section id="fs-panel-danger" role="tabpanel" aria-labelledby="fs-tab-danger" tabindex="0" class="panel panel-danger">
    <header class="panel-head">
      <h2 class="h3">{{ t.settings.danger.title }}</h2>
    </header>

    <div class="row">
      <div class="row-text">
        <p class="row-title">
          {{ status === 'paused' ? words.resume : words.pause }}
          <span :class="tag.cls">
            {{ tag.text }}
          </span>
        </p>
        <p class="row-desc">
          {{ pauseDescription(status, current.kind) }}
        </p>
      </div>
      <div class="row-control row-control-end">
        <button type="button" class="btn btn-outline" :disabled="statusLocked" :aria-disabled="statusBusy ? 'true' : undefined" @click="togglePause">
          <Icon :name="status === 'paused' ? 'play' : 'pause'" /> {{ statusBusy ? t.settings.danger.working : status === 'paused' ? words.resume : words.pause }}
        </button>
      </div>
    </div>

    <div v-if="isList" class="row">
      <div class="row-text">
        <p class="row-title">{{ t.lists.danger.exportTitle }}</p>
        <p class="row-desc">{{ t.lists.danger.exportDesc(people) }}</p>
      </div>
      <div class="row-control row-control-end cluster">
        <a class="btn btn-outline" :href="api.listExportUrl(current.id)" download><Icon name="download" /> CSV</a>
      </div>
    </div>

    <div v-else class="row">
      <div class="row-text">
        <p class="row-title">{{ t.settings.danger.exportTitle }}</p>
        <p class="row-desc">
          {{ total === undefined ? t.settings.danger.exportEvery : t.settings.danger.exportAll({ n: total, count: totalCount }) }}
        </p>
      </div>
      <div class="row-control row-control-end cluster">
        <button type="button" class="btn btn-outline" :aria-disabled="exporting ? 'true' : undefined" @click="exportAs('csv')">
          <Icon :name="exporting === 'csv' ? 'clock' : 'download'" /> CSV
        </button>
        <button type="button" class="btn btn-outline" :aria-disabled="exporting ? 'true' : undefined" @click="exportAs('json')">
          <Icon :name="exporting === 'json' ? 'clock' : 'download'" /> JSON
        </button>
      </div>
    </div>

    <div class="row row-delete">
      <div class="row-text">
        <p class="row-title">{{ words.deleteTitle }}</p>
        <p class="row-desc">
          {{ isList ? t.lists.danger.deleteDesc(people) : t.settings.danger.deleteDesc({ n: total ?? null, count: totalCount, channels: chans.length }) }}
        </p>
      </div>
      <div class="row-control">
        <div v-if="deleted" class="deleted" role="status">
          <p>{{ isList ? t.lists.settings.deleted : t.settings.danger.deleted }}</p>
        </div>
        <form v-else class="field" novalidate @submit.prevent="deleteForm">
          <label
            class="field-label del-label"
            for="fs-confirm"
            v-html="t.settings.danger.confirmLabel({ name: nameTag })"
          ></label>
          <input id="fs-confirm" v-model="confirmName" class="input" autocomplete="off" spellcheck="false" aria-describedby="fs-confirm-hint" />
          <p id="fs-confirm-hint" class="field-hint">{{ canDelete ? t.settings.danger.nameMatches : t.settings.danger.mustMatch }}</p>
          <p v-if="deleteError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ deleteError }}</p>
          <button type="submit" class="btn btn-danger del-btn" :disabled="!canDelete" :aria-disabled="deleting ? 'true' : undefined">
            <Icon name="trash" /> {{ deleting ? t.settings.danger.deleting : words.deleteForm }}
          </button>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped src="./settings-panel.css"></style>
<style scoped>
.del-label {
  font-weight: 500;
}
.del-label :deep(.del-name) {
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  padding: 0.05em 0.35em;
  border-radius: 3px;
  background: var(--bg-sunk);
}
.del-btn {
  justify-self: start;
  margin-top: var(--s-2);
}
.deleted {
  padding: var(--s-2) 0;
  color: var(--fg-muted);
}
@media (max-width: 560px) {
  .del-btn {
    justify-self: stretch;
  }
}
</style>
