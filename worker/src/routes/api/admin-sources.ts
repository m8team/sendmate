import { builtWithUrl, type AdminSourceInfo, type AdminSourcesDto } from "@sendm8/shared";
import { createRouter, requireAdmin } from "../../app";
import { ApiError } from "../../lib/api-error";
import { inboxKey } from "../../lib/email-address";

/**
 * GET /api/admin/sources?users=<ids>&owners=<addresses>: for the accounts and no-account owners a page of
 * the admin console shows, what they said about how they found sendm8 and what their forms were built
 * with (built-with.ts), worked out here from referrers already stored. Its own route rather than a column
 * of the Users and Forms queries, so those stay as they are.
 *
 * Cost: nothing here scans a table. The forms come from forms_user_idx (accounts) or forms_owner_inbox_idx
 * (no-account owners), at most MAX_FORMS of them; each reads its newest SAMPLE submissions through
 * submissions_form_idx, or a list its newest SAMPLE sign-ups through subscribers_list_position_idx. A page
 * of 30 users with two forms each reads about 60 forms and 3,000 index rows, whether the instance has 100
 * forms or 10,000: the cost follows the forms on the page, not the forms there are.
 */
export const adminSourcesRoutes = createRouter();
adminSourcesRoutes.use("*", requireAdmin);

/** How many of a form's newest submissions (or a list's newest sign-ups) are read for their page hosts. */
const SAMPLE = 50;
const MAX_FORMS = 500;
const MAX_KEYS = 100;

const listParam = (value: string | undefined) =>
  [...new Set((value ?? "").split(",").map((v) => v.trim()).filter(Boolean))];

/** The newest SAMPLE page addresses a form or list was used from, as one JSON array per row. */
const REFS = `CASE WHEN f.kind = 'list'
    THEN (SELECT json_group_array(ref) FROM (SELECT source AS ref FROM subscribers WHERE list_id = f.id ORDER BY position DESC LIMIT ${SAMPLE}))
    ELSE (SELECT json_group_array(ref) FROM (SELECT json_extract(meta, '$.referrer') AS ref, status FROM submissions WHERE form_id = f.id ORDER BY id DESC LIMIT ${SAMPLE})
          WHERE status IN ('ok', 'held')) END`;

/** Tools by how many forms used a page from them, most first. */
function tally(rows: { key: string; refs: string | null }[]): Map<string, AdminSourceInfo["builtWith"]> {
  const byKey = new Map<string, Map<string, { tool: string; likely: boolean; forms: number }>>();
  for (const row of rows) {
    const tools = new Map<string, boolean>();
    for (const ref of JSON.parse(row.refs ?? "[]") as (string | null)[]) {
      const found = builtWithUrl(ref);
      if (found) tools.set(found.tool, found.likely && (tools.get(found.tool) ?? true));
    }
    const counts = byKey.get(row.key) ?? new Map();
    for (const [tool, likely] of tools) {
      const entry = counts.get(tool) ?? { tool, likely, forms: 0 };
      entry.forms += 1;
      entry.likely &&= likely;
      counts.set(tool, entry);
    }
    byKey.set(row.key, counts);
  }
  return new Map([...byKey].map(([key, counts]) => [key, [...counts.values()].sort((a, b) => b.forms - a.forms || a.tool.localeCompare(b.tool))]));
}

adminSourcesRoutes.get("/sources", async (c) => {
  const users = listParam(c.req.query("users"));
  const owners = listParam(c.req.query("owners")).map((e) => e.toLowerCase());
  if (users.length > MAX_KEYS || owners.length > MAX_KEYS) throw new ApiError(422, "validation_failed", `At most ${MAX_KEYS} users and ${MAX_KEYS} owners.`);
  const data: AdminSourcesDto = { users: {}, owners: {} };
  if (users.length === 0 && owners.length === 0) return c.json({ data });

  const db = c.env.DB;
  const marks = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `?${i + from}`).join(", ");
  const inboxes = [...new Set(owners.map(inboxKey).filter((k): k is string => k !== null))];
  const statements: D1PreparedStatement[] = [];
  if (users.length) {
    statements.push(
      db.prepare(`SELECT user_id AS key, heard_from AS heardFrom, heard_from_detail AS heardFromDetail FROM user_settings WHERE user_id IN (${marks(users.length)})`).bind(...users),
      db.prepare(`SELECT f.user_id AS key, ${REFS} AS refs FROM forms f WHERE f.user_id IN (${marks(users.length)}) ORDER BY f.created_at DESC LIMIT ${MAX_FORMS}`).bind(...users),
    );
  }
  if (owners.length) {
    statements.push(
      // The earliest answer when one address has more than one row outside an account.
      db
        .prepare(
          `SELECT email AS key, heard_from AS heardFrom, heard_from_detail AS heardFromDetail FROM email_addresses
           WHERE user_id IS NULL AND heard_from IS NOT NULL AND email IN (${marks(owners.length)}) ORDER BY heard_from_at DESC`,
        )
        .bind(...owners),
      db
        .prepare(
          `SELECT lower(f.owner_email) AS key, ${REFS} AS refs FROM forms f
           WHERE f.user_id IS NULL AND f.owner_inbox IN (${marks(Math.max(inboxes.length, 1))}) AND lower(f.owner_email) IN (${marks(owners.length, Math.max(inboxes.length, 1) + 1)})
           ORDER BY f.created_at DESC LIMIT ${MAX_FORMS}`,
        )
        .bind(...(inboxes.length ? inboxes : [""]), ...owners),
    );
  }
  const results = (await db.batch(statements)).map((r) => r.results as Record<string, string | null>[]);
  const fill = (target: Record<string, AdminSourceInfo>, keys: string[], answers: Record<string, string | null>[], forms: Record<string, string | null>[]) => {
    const said = new Map(answers.map((a) => [a.key!, a]));
    const built = tally(forms as { key: string; refs: string | null }[]);
    for (const key of keys) {
      target[key] = { heardFrom: said.get(key)?.heardFrom ?? null, heardFromDetail: said.get(key)?.heardFromDetail ?? null, builtWith: built.get(key) ?? [] };
    }
  };
  let i = 0;
  if (users.length) fill(data.users, users, results[i++]!, results[i++]!);
  if (owners.length) fill(data.owners, owners, results[i++]!, results[i++]!);
  return c.json({ data });
});
