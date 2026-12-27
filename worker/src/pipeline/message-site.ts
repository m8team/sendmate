import { defaultFormName, type SubmissionMeta } from "@sendm8/shared";
import type { FormRow } from "../db/client";
import { hostAllowed } from "../lib/http";
import { realWebsite, statedSite } from "./zero-signup";

/** Longer than this, a hostname is left out of a subject line: cut short, it could read as another site. */
const MAX_HOST = 60;

/** The form still has the exact name it was given when a message to its owner's address made it. */
export const hasDefaultName = (form: Pick<FormRow, "name" | "ownerEmail" | "kind">): boolean =>
  Boolean(form.ownerEmail) && form.name === defaultFormName(form.ownerEmail!, form.kind);

/**
 * The website a message came from, as a hostname to name the form by, or null. It comes from the Referer, which
 * a script can set to anything, so it passes both of the confirmation email's checks: a public website, not a
 * local one, a reserved one or sendm8's own (realWebsite), and a plain hostname, never an IP address, with
 * internationalised names in their xn-- form (statedSite). When the form only accepts posts from some
 * domains, it has to be one of those.
 */
export function messageSite(form: Pick<FormRow, "allowedOrigins">, meta: Pick<SubmissionMeta, "referrer">, appUrl: string): string | null {
  const own = new URL(appUrl).hostname;
  const site = statedSite(realWebsite(meta.referrer, own) ?? undefined, own);
  if (!site || site.length > MAX_HOST) return null;
  return form.allowedOrigins.length && !hostAllowed(site, form.allowedOrigins) ? null : site;
}
