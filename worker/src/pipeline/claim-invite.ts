import type { FormRow, SubmissionRow } from "../db/client";

/**
 * Whether this notification is the one that invites a no-account form's owner to sign in, and if so,
 * records that it was shown so it never repeats. Most owners never sign in, and those who do keep using
 * their form far more often, so the email says once, concretely, what signing in adds. It waits for the
 * first message that clearly isn't the owner's own test: one from another IP address (by its keyed hash)
 * than the form's first stored message, which is almost always the one that set the form up.
 *
 * One query, and only until it has been shown: the comparison and the record are one conditional write,
 * so two deliveries at once can't both show it. Called once the notification is cleared to go out, so it
 * isn't spent on a message that waits for a digest.
 */
export async function claimInviteDue(env: Env, form: Pick<FormRow, "id" | "userId" | "settings">, submission: Pick<SubmissionRow, "meta">, now: number): Promise<boolean> {
  if (form.userId || form.settings.claimInviteAt || !submission.meta.ipHash) return false;
  const row = await env.DB.prepare(
    `UPDATE forms SET settings = json_set(settings, '$.claimInviteAt', ?1)
     WHERE id = ?2 AND user_id IS NULL AND json_extract(settings, '$.claimInviteAt') IS NULL
       AND ?3 IS NOT (SELECT json_extract(meta, '$.ipHash') FROM submissions WHERE form_id = ?2 ORDER BY id LIMIT 1)
     RETURNING id`,
  )
    .bind(now, form.id, submission.meta.ipHash)
    .first();
  return row !== null;
}
