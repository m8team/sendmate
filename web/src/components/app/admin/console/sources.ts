/**
 * "Said" and "built with" for the console's pages that show accounts and no-account owners: what the owner
 * answered to "How did you hear about sendm8?", and the tools their forms' pages were made with, read by
 * GET /api/admin/sources from referrers already stored (packages/shared/src/built-with.ts).
 */
import type { AdminSourceInfo, AdminSourcesDto } from '@sendm8/shared';
import { api } from '../../../../lib/api/endpoints';
import { heardFromLabel } from '../../../../lib/heardFrom';

/** The answer, short: "AI tool / Muse". The label's examples in brackets are left off. */
export function saidText(info: Pick<AdminSourceInfo, 'heardFrom' | 'heardFromDetail'> | undefined): string {
  if (!info?.heardFrom) return '';
  const label = info.heardFrom === 'skipped' ? 'Skipped' : heardFromLabel(info.heardFrom).replace(/\s*[(（].*$/, '').replace(/^An? /, '');
  return info.heardFromDetail ? `${label} / ${info.heardFromDetail}` : label;
}

/** The tools, most forms first: "Muse (likely), Lovable · 2 forms". */
export function builtText(info: Pick<AdminSourceInfo, 'builtWith'> | undefined): string {
  return (info?.builtWith ?? []).map((b) => `${b.tool}${b.likely ? ' (likely)' : ''}${b.forms > 1 ? ` · ${b.forms} forms` : ''}`).join(', ');
}

/** The accounts and no-account owners among rows, once each, for one request. */
export function sourceKeys(rows: { userId: string | null; owner: string | null }[]): { users: string[]; owners: string[] } {
  const users = new Set<string>();
  const owners = new Set<string>();
  for (const r of rows) {
    if (r.userId) users.add(r.userId);
    else if (r.owner) owners.add(r.owner.toLowerCase());
  }
  return { users: [...users].slice(0, 100), owners: [...owners].slice(0, 100) };
}

/** The info for one row, from a loaded answer. */
export function sourceFor(sources: AdminSourcesDto | null, row: { userId: string | null; owner: string | null }): AdminSourceInfo | undefined {
  if (!sources) return undefined;
  return row.userId ? sources.users[row.userId] : row.owner ? sources.owners[row.owner.toLowerCase()] : undefined;
}

/** Loads them, or nothing when it fails: it's extra information, never worth an error on the page. */
export async function loadSources(rows: { userId: string | null; owner: string | null }[]): Promise<AdminSourcesDto | null> {
  const { users, owners } = sourceKeys(rows);
  if (!users.length && !owners.length) return null;
  return api.adminSources(users, owners).catch(() => null);
}
