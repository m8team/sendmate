/** Pure helpers for how a form's status and monthly usage read, shared by the inbox and the rack. */
import type { FormStatus } from '../../../lib/api/types';
import { t } from '../../../i18n';

/** The status tag next to a form's name. */
export function formStatusTag(status: FormStatus): { text: string; cls: string } {
  switch (status) {
    case 'active':
      return { text: t.inbox.formStatus.active, cls: 'tag-ok' };
    case 'paused':
      return { text: t.inbox.formStatus.paused, cls: '' };
    case 'pending_confirmation':
      return { text: t.inbox.formStatus.awaiting, cls: 'tag-warn' };
    default:
      return { text: t.inbox.formStatus.disabled, cls: 'tag-signal' };
  }
}

/** Whole-number percentage of the monthly limit used, capped at 100. */
export const usagePct = (count: number, limit: number) => Math.min(100, Math.round((count / Math.max(1, limit)) * 100));

/** The address part of a `/f/you@example.com` endpoint (`/l/` for a list). */
export const emailAddressOf = (emailEndpoint: string | null | undefined) => emailEndpoint?.split(/\/[fl]\//)[1];
