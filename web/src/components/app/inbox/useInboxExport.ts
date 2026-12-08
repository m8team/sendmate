/**
 * Talks to the export menu in the topbar (ExportMenu.astro, outside this island):
 * it sends `sendm8:export` with the format, and we tell it what's in view with `sendm8:inbox-view`.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { download, exportAll, exportFilename } from '../../../lib/api/export';
import { friendlyError } from '../../../lib/api/errors';
import { toast } from '../../../lib/toast';
import { apiFilter, exportScopeNote } from './folders';
import type { Submissions } from './useSubmissions';
import { t } from '../../../i18n';

export function useInboxExport(list: Submissions, form: () => { id: string; name: string }) {
  const { filter, appliedQuery, folderCounts } = list;
  const exporting = ref(false);

  async function exportAs(kind: 'csv' | 'json') {
    if (exporting.value) return;
    exporting.value = true;
    const f = apiFilter(filter.value);
    const m = t.inbox.exportMenu;
    const format = kind.toUpperCase();
    toast((appliedQuery.value ? m.packingSearch : m.packing)({ folder: t.inbox.foldersInline[f], format }));
    try {
      const result = await exportAll(form().id, kind, f, appliedQuery.value);
      if (result.rows === 0) {
        toast(m.nothing);
        return;
      }
      download(exportFilename(form().name, f, kind), result.content, result.mime);
      toast(result.rows === null ? m.exported({ format }) : m.exportedN({ n: result.rows, format }));
    } catch (err) {
      toast(m.failed({ reason: friendlyError(err) }));
    } finally {
      exporting.value = false;
    }
  }

  function announceView() {
    const note = exportScopeNote(filter.value, appliedQuery.value, folderCounts.value);
    window.dispatchEvent(new CustomEvent('sendm8:inbox-view', { detail: { note } }));
  }
  watch([filter, appliedQuery, folderCounts], announceView);

  function onExport(e: Event) {
    const kind = (e as CustomEvent<'csv' | 'json'>).detail;
    if (kind === 'csv' || kind === 'json') exportAs(kind);
  }
  onMounted(() => window.addEventListener('sendm8:export', onExport));
  onBeforeUnmount(() => window.removeEventListener('sendm8:export', onExport));

  return { announceView };
}
