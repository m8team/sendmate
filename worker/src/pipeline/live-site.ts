import { realWebsite, statedSite } from "./zero-signup";

/** How many of the newest candidates to look at: the SQL has already dropped local addresses and our own. */
const LOOK_AT = 20;

/**
 * The public website one of these forms' messages came from, as a hostname, or null when none has: they
 * hold only setup tests, messages from a script, or ones sent from someone's own computer. A site that
 * hides its address (Referrer-Policy: no-referrer) looks the same as none, so nothing should be refused on it.
 */
export async function liveSite(env: Env, formIds: string[]): Promise<string | null> {
  if (!formIds.length) return null;
  const ownHost = new URL(env.APP_URL).hostname;
  const { results } = await env.DB.prepare(
    `SELECT json_extract(meta, '$.referrer') AS referrer FROM submissions
     WHERE form_id IN (SELECT value FROM json_each(?1)) AND status = 'ok'
       AND json_extract(meta, '$.referrer') LIKE 'http%'
       AND json_extract(meta, '$.referrer') NOT LIKE '%://localhost%'
       AND json_extract(meta, '$.referrer') NOT LIKE '%://127.0.0.1%'
       AND json_extract(meta, '$.referrer') NOT LIKE ?2
     ORDER BY id DESC LIMIT ${LOOK_AT}`,
  )
    .bind(JSON.stringify(formIds), `%://${ownHost}%`)
    .all<{ referrer: string }>();
  // One at a time: an address may hold a comma, which realWebsite reads as the start of the next one.
  for (const { referrer } of results) {
    // statedSite leaves out bare IP addresses: a phone testing a computer's site on the same Wi-Fi.
    const site = statedSite(realWebsite(referrer, ownHost) ?? undefined, ownHost);
    if (site) return site;
  }
  return null;
}
