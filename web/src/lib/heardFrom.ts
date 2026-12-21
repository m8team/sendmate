/** "How did you hear about sendm8?": the choices and their labels, shared by the question and the admin panel. */
import { HEARD_FROM_AI_NAMES, HEARD_FROM_CHOICES as CHOICES, HEARD_FROM_DETAIL_MAX, heardFromGroup, type HeardFromChoice } from '@sendm8/shared';
import { t } from '../i18n';

export const HEARD_FROM_LABELS: Record<HeardFromChoice | 'skipped', string> = t.rack.heardFrom.choices;

export const HEARD_FROM_CHOICES = CHOICES.map((value) => ({ value, label: HEARD_FROM_LABELS[value] }));

/**
 * One-tap names under the AI answer, because almost nobody types one into the box. The pick fills the
 * free-text detail, so the API and the database stay as they are. The same list as the confirmed page's.
 */
export const AI_NAMES: readonly string[] = HEARD_FROM_AI_NAMES;

/** The free-text box is optional and capped, matching the API. */
export { HEARD_FROM_DETAIL_MAX };

/** The label for a stored answer: the legacy AI answers read as the one AI choice; anything unknown as itself. */
export function heardFromLabel(source: string): string {
  return HEARD_FROM_LABELS[heardFromGroup(source) as keyof typeof HEARD_FROM_LABELS] ?? source;
}

/**
 * Share of all answers, as a whole percentage (skips excluded, so the bars describe real answers). The
 * legacy AI answers are counted with ai_tool; `split` says how many came in under each, when any did.
 */
export function sourceShares(sources: { source: string; count: number }[]) {
  const counts = new Map<string, number>();
  for (const s of sources) {
    if (s.source !== 'skipped') counts.set(heardFromGroup(s.source), (counts.get(heardFromGroup(s.source)) ?? 0) + s.count);
  }
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const n = (source: string) => sources.filter((s) => s.source === source).reduce((sum, s) => sum + s.count, 0);
  const legacy = n('ai_assistant') + n('ai_builder');
  return [...counts.entries()]
    .map(([source, count]) => ({
      source,
      count,
      label: heardFromLabel(source),
      pct: total ? Math.round((count / total) * 100) : 0,
      // How the AI answers came in, while some still date from the two AI choices offered before.
      ...(source === 'ai_tool' && legacy > 0 && { split: { tool: n('ai_tool'), assistant: n('ai_assistant'), builder: n('ai_builder') } }),
    }))
    .sort((a, b) => b.count - a.count);
}
