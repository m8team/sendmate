<script setup lang="ts">
/** Download links for uploaded files, plus any that were dropped on the way in. */
import Icon from '../../ui/Icon.vue';
import type { SubmissionFile } from '../../../lib/api/types';
import { fileSize } from '../../../lib/api/adapters';
import { t } from '../../../i18n';

defineProps<{ files: SubmissionFile[]; dropped: string[] }>();
</script>

<template>
  <ul v-if="files.length" role="list" class="files" :aria-label="t.inbox.detail.filesLabel">
    <li v-for="f in files" :key="f.id">
      <a class="file" :href="f.url" :download="f.name">
        <span class="file-ico" aria-hidden="true"><Icon name="paperclip" :size="18" /></span>
        <span class="file-name">{{ f.name }} <Icon name="download" :size="14" /></span>
        <span class="mono file-meta">{{ t.inbox.detail.fileMeta({ size: fileSize(f.size), type: f.type.split('/')[1]?.toUpperCase() || t.inbox.detail.fileTypeUnknown, field: f.field }) }}</span>
      </a>
    </li>
  </ul>
  <p v-if="dropped.length" class="dropped mono">{{ t.inbox.detail.filesDropped({ names: dropped.join(', ') }) }}</p>
</template>

<style scoped>
.files {
  display: grid;
  gap: var(--s-2);
}
.file {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: var(--s-3);
  align-items: center;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--line);
  border-radius: var(--r-2);
  background: var(--bg-raised);
}
.file-ico {
  grid-row: span 2;
}
.file-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.file-meta {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
a.file {
  text-decoration: none;
  color: var(--fg);
}
a.file:hover {
  border-style: solid;
  background: var(--bg);
}
.file-name :deep(svg) {
  vertical-align: -2px;
  color: var(--fg-muted);
}
.dropped {
  margin-top: var(--s-2);
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
</style>
