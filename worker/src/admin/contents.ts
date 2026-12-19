import type { AdminFieldValue, AdminSubmissionContents, SubmissionMeta } from "@sendm8/shared";
import { PHISHING_FIELD_NAMES, sensitiveFieldName } from "../pipeline/spam";

/**
 * What a visitor wrote, for the admin console: each field's value as plain text (arrays joined), the
 * special `_fields`, and uploaded files by name and size only. Values of fields that ask for a password,
 * card number or the like are withheld until the admin asks for them, and never appear in the preview.
 *
 * In a list every value and every row is cut to a budget, so one 64 KB submission can't swell a page of
 * 50; the full submission comes one at a time from GET /admin/submissions/:id/contents.
 */

/** Characters per value in a list, and per row across all its values. */
export const LIST_VALUE_CHARS = 400;
export const LIST_ROW_CHARS = 2000;
/** Fields per row in a list; past this they're counted, not listed. */
export const LIST_FIELDS = 30;
/** Characters of the one-line preview. */
export const PREVIEW_CHARS = 160;

type Budget = { value: number; row: number; fields: number };
const LIST: Budget = { value: LIST_VALUE_CHARS, row: LIST_ROW_CHARS, fields: LIST_FIELDS };
const FULL: Budget = { value: Infinity, row: Infinity, fields: Infinity };

const asText = (value: unknown): string => (Array.isArray(value) ? value.map(asText).join(", ") : value === null || value === undefined ? "" : String(value));

/** The field names a submission's spam reasons say were sensitive (`sensitive_field:password`). */
const flaggedNames = (reasons: string[] | undefined) => new Set((reasons ?? []).filter((r) => r.startsWith("sensitive_field:")).map((r) => r.slice("sensitive_field:".length)));

export function submissionContents(dataJson: string | null, meta: Partial<SubmissionMeta> | null, opts: { full?: boolean; reveal?: boolean } = {}): AdminSubmissionContents {
  const budget = { ...(opts.full ? FULL : LIST) };
  let data: Record<string, unknown> = {};
  try {
    data = dataJson ? (JSON.parse(dataJson) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  const flagged = flaggedNames(meta?.spamReasons);
  const take = (name: string, raw: unknown, sensitive: boolean): AdminFieldValue => {
    const text = asText(raw);
    if (sensitive && !opts.reveal) return { name, value: null, truncated: false, sensitive, length: text.length };
    const room = Math.max(0, Math.min(budget.value, budget.row));
    const value = text.length > room ? text.slice(0, room) : text;
    budget.row -= value.length;
    return { name, value, truncated: value.length < text.length, sensitive, length: text.length };
  };

  const entries = Object.entries(data).filter(([name]) => !name.startsWith("_"));
  const fields = entries.slice(0, budget.fields).map(([name, raw]) => take(name, raw, sensitiveFieldName(name) || flagged.has(name)));
  const special = Object.entries(meta?.special ?? {})
    .filter(([name, raw]) => name !== "_via" && asText(raw).trim())
    .map(([name, raw]) => take(name, raw, false));
  const preview = fields
    .filter((f) => !f.sensitive && f.value?.trim())
    .map((f) => f.value!.replace(/\s+/g, " ").trim())
    .join(" · ");
  return {
    fields,
    special,
    files: (meta?.files ?? []).map((f) => ({ field: f.field, name: f.name, size: f.size })),
    preview: preview.length > PREVIEW_CHARS ? `${preview.slice(0, PREVIEW_CHARS - 1)}…` : preview,
    omittedFields: Math.max(0, entries.length - fields.length),
  };
}

/**
 * A submission's text as SQL, for grouping identical messages: its values joined, leaving out `_fields`,
 * values that look like an email address (they differ between otherwise identical floods), and fields
 * that ask for a password or card number. Held submissions give NULL, since those are the phishing ones.
 */
export function messageKeySql(data: string, status: string): string {
  const names = PHISHING_FIELD_NAMES.map((n) => `'${n}'`).join(", ");
  const bare = "lower(replace(replace(replace(replace(replace(key, ' ', ''), '_', ''), '-', ''), '.', ''), ':', ''))";
  return `(CASE WHEN ${status} = 'held' THEN NULL ELSE (
    SELECT substr(group_concat(trim(value), ' · '), 1, 160) FROM json_each(${data})
    WHERE substr(key, 1, 1) <> '_' AND trim(value) <> '' AND value NOT LIKE '%_@_%._%' AND ${bare} NOT IN (${names})
  ) END)`;
}
