import type { Locale } from '@sendm8/shared/i18n';
import { t } from '../../i18n';
/** One typed function per API route. Shapes come from @sendm8/shared, the contract. */
import type {
  ActivityFilters,
  AdminFormDetailDto,
  AdminFormListItem,
  AdminListListItem,
  AdminListPulseDto,
  AdminNewFormItem,
  AdminSignUpItem,
  AdminNowDto,
  AdminRefusedDto,
  AdminOffendersDto,
  AdminSubmissionContents,
  AdminSubmissionItem,
  AdminSourcesDto,
  AdminUserDetailDto,
  AdminUserListItem,
  BulkDisablePreviewDto,
  BulkDisableResultDto,
  NewEndpointsPause,
  AdminGrowthDto,
  NeedMoreAnswer,
  AdminHostsDto,
  AdminPulseDto,
  PulseRange,
  AdminReportDto,
  AdminUsageDto,
  BlocklistEntryDto,
  BlocklistType,
  BulkAction,
  ChannelDto,
  CreatedChannelDto,
  DailyStat,
  EmailAddressDto,
  EmailSettingsDto,
  ErrorGroupDto,
  FormDto,
  FormSettings,
  FormStatus,
  HeardFrom,
  MeDto,
  Page,
  SubmissionDto,
  SubmissionFilter,
  SubmitFailure,
  SubmitSuccess,
  SubscriberDto,
} from '@sendm8/shared';
import { ApiRequestError, apiFetch, request, requestPage } from './client';

const enc = encodeURIComponent;

/** The API accepts up to 100 ids per bulk call. */
export const BULK_MAX = 100;

export interface CreateFormInput {
  name: string;
  allowedOrigins?: string[];
  redirectUrl?: string | null;
  settings?: FormSettings;
}

export interface UpdateFormInput extends Partial<CreateFormInput> {
  status?: Extract<FormStatus, 'active' | 'paused'>;
}

export type CreateChannelInput =
  | { type: 'email'; emailAddressId: string }
  | { type: 'discord'; webhookUrl: string }
  | { type: 'slack'; webhookUrl: string }
  | { type: 'telegram'; botToken: string; chatId: string }
  | { type: 'webhook'; url: string };

export interface ListSubscribersQuery {
  /** Only people whose address contains this. */
  q?: string;
  cursor?: string | null;
  limit?: number;
}

/** A page of people on a list, newest first, with how many are on it in all. */
export type SubscriberPage = Page<SubscriberDto> & { total: number };

export interface ListSubmissionsQuery {
  filter?: SubmissionFilter;
  q?: string;
  cursor?: string | null;
  limit?: number;
}

export const api = {
  // ── Auth ────────────────────────────────────────────────────────────────
  /** A refused or failed GitHub/Google sign-in comes back to the sign-in page with `?error=`. */
  signInSocial: (provider: 'github' | 'google', callbackURL = '/app') =>
    apiFetch('/api/auth/sign-in/social', { method: 'POST', body: { provider, callbackURL, errorCallbackURL: '/app/sign-in' } }).then(
      (res) => res.json() as Promise<{ url: string; redirect: boolean }>,
    ),
  /** Asks for a sign-in code by email. The answer is the same whether or not the address gets one. */
  sendSignInCode: (email: string, lang: Locale) => request<{ sent: true }>('/api/sign-in-code/send', { method: 'POST', body: { email, lang } }),
  /** Signs in with an emailed code; the session cookie comes with the answer. */
  signInWithCode: (email: string, code: string) => request<{ signedIn: true }>('/api/sign-in-code/verify', { method: 'POST', body: { email, code } }),
  signOut: () => apiFetch('/api/auth/sign-out', { method: 'POST', body: {} }).then(() => undefined),
  devLogin: (email = 'dev@sendm8.local') => request<{ userId: string; email: string }>('/api/dev/login', { method: 'POST', body: { email } }),
  me: () => request<MeDto>('/api/me'),
  /** Answer "How did you hear about sendm8?", or skip it. Either way it isn't asked again, and the answer is kept as first given. */
  heardFrom: (source: HeardFrom | 'skipped', detail?: string) =>
    request<{ heardFrom: HeardFrom | 'skipped' }>('/api/settings/heard-from', {
      method: 'PUT',
      body: { source, ...(source !== 'skipped' && detail?.trim() && { detail: detail.trim() }) },
    }),
  /** Adds or changes the few words under that answer (a name, who to thank), for a few minutes after it. Empty clears them. */
  heardFromDetail: (detail: string) =>
    request<{ heardFromDetail: string | null }>('/api/settings/heard-from', { method: 'PATCH', body: { detail: detail.trim() } }),
  /** "Need more?" was opened. Counted once a day per account. */
  needMoreOpened: () => apiFetch('/api/need-more/open', { method: 'POST' }).then(() => undefined),
  /** The extras they'd want and whether they'd pay, in place of any earlier answer. */
  needMoreAnswer: (answer: NeedMoreAnswer) => apiFetch('/api/need-more/answer', { method: 'PUT', body: answer }).then(() => undefined),
  /** The dashboard's language, which the account's emails follow too. */
  setLocale: (locale: Locale) => request<{ locale: Locale }>('/api/settings/locale', { method: 'PUT', body: { locale } }),
  /** Better Auth's session probe: 200 with `null` when signed out, so it doesn't log a 401. */
  hasSession: () =>
    apiFetch('/api/auth/get-session')
      .then((res) => res.json() as Promise<{ session?: unknown } | null>)
      .then((body) => Boolean(body?.session)),

  /** Posts a submission to a form's public endpoint as an AJAX form would. */
  submit: async (formId: string, data: Record<string, string>) => {
    let res: Response;
    try {
      res = await fetch(`/f/${enc(formId)}`, {
        method: 'POST',
        credentials: 'omit',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {
      throw new ApiRequestError(0, 'network', t.data.request.networkShort);
    }
    const body = (await res.json().catch(() => null)) as SubmitSuccess | SubmitFailure | null;
    if (!res.ok || !body || body.ok !== true) {
      const error = body && body.ok === false ? body.error : null;
      throw new ApiRequestError(res.status, error?.code ?? `http_${res.status}`, error?.message ?? 'The endpoint didn’t accept the test.');
    }
    return body;
  },

  // ── Forms ───────────────────────────────────────────────────────────────
  listForms: () => request<FormDto[]>('/api/forms'),
  getForm: (id: string) => request<FormDto>(`/api/forms/${enc(id)}`),
  createForm: (input: CreateFormInput) => request<FormDto>('/api/forms', { method: 'POST', body: input }),
  updateForm: (id: string, input: UpdateFormInput) => request<FormDto>(`/api/forms/${enc(id)}`, { method: 'PATCH', body: input }),
  deleteForm: (id: string) => request<void>(`/api/forms/${enc(id)}`, { method: 'DELETE' }),
  stats: (id: string, days = 30) => request<DailyStat[]>(`/api/forms/${enc(id)}/stats`, { query: { days } }),
  setTurnstile: (id: string, secretKey: string) =>
    request<{ turnstileConfigured: boolean }>(`/api/forms/${enc(id)}/turnstile`, { method: 'PUT', body: { secretKey } }),
  deleteTurnstile: (id: string) => request<void>(`/api/forms/${enc(id)}/turnstile`, { method: 'DELETE' }),

  // ── Lists (a list is a form with kind "list": the calls above read, change and delete it) ──
  createList: (name: string) => request<FormDto>('/api/forms', { method: 'POST', body: { name: name.trim(), kind: 'list' } }),
  listSubscribers: (listId: string, q: ListSubscribersQuery = {}) =>
    apiFetch(`/api/lists/${enc(listId)}/subscribers`, { query: { q: q.q?.trim(), cursor: q.cursor, limit: q.limit } }).then(
      (res) => res.json() as Promise<SubscriberPage>,
    ),
  deleteSubscriber: (listId: string, subscriberId: string) => request<void>(`/api/lists/${enc(listId)}/subscribers/${enc(subscriberId)}`, { method: 'DELETE' }),
  /** Removes whoever signed up with this address, however they spelled it. */
  removeAddress: (listId: string, email: string) => request<{ removed: number }>(`/api/lists/${enc(listId)}/remove`, { method: 'POST', body: { email: email.trim() } }),
  /** The whole list as a CSV download: a plain link, so the browser saves it with the server's file name. */
  listExportUrl: (listId: string) => `/api/lists/${enc(listId)}/export`,

  // ── Submissions ─────────────────────────────────────────────────────────
  listSubmissions: (formId: string, q: ListSubmissionsQuery = {}) =>
    requestPage<SubmissionDto>(`/api/forms/${enc(formId)}/submissions`, {
      query: { filter: q.filter, q: q.q?.trim(), cursor: q.cursor, limit: q.limit },
    }),
  getSubmission: (id: string) => request<SubmissionDto>(`/api/submissions/${enc(id)}`),
  /** Retries failed and skipped deliveries now. Resolves with the updated submission. */
  retrySubmission: (id: string) => request<SubmissionDto>(`/api/submissions/${enc(id)}/retry`, { method: 'POST' }),
  updateSubmission: (id: string, input: { starred?: boolean; status?: 'ok' | 'spam' }) =>
    request<SubmissionDto>(`/api/submissions/${enc(id)}`, { method: 'PATCH', body: input }),
  deleteSubmission: (id: string) => request<void>(`/api/submissions/${enc(id)}`, { method: 'DELETE' }),
  /** At most 100 ids per call (use `bulkAll` for more). */
  bulk: (formId: string, ids: string[], action: BulkAction, opts: { keepalive?: boolean } = {}) =>
    request<{ affected: number }>(`/api/forms/${enc(formId)}/submissions/bulk`, { method: 'POST', body: { ids, action }, keepalive: opts.keepalive }),
  /** One export page (max 1,000 rows). Use `exportAll` in export.ts to stitch pages. */
  exportPage: (formId: string, format: 'csv' | 'json', filter: SubmissionFilter, cursor?: string | null, q?: string) =>
    apiFetch(`/api/forms/${enc(formId)}/export`, {
      query: { format, filter, q: q?.trim(), cursor },
      headers: { accept: format === 'csv' ? 'text/csv, application/json' : 'application/json' },
    }),

  // ── Channels ────────────────────────────────────────────────────────────
  listChannels: (formId: string) => request<ChannelDto[]>(`/api/forms/${enc(formId)}/channels`),
  createChannel: (formId: string, input: CreateChannelInput, label?: string) =>
    request<CreatedChannelDto>(`/api/forms/${enc(formId)}/channels`, { method: 'POST', body: label?.trim() ? { ...input, label: label.trim() } : input }),
  updateChannel: (id: string, patch: { enabled?: boolean; label?: string }) => request<ChannelDto>(`/api/channels/${enc(id)}`, { method: 'PATCH', body: patch }),
  deleteChannel: (id: string) => request<void>(`/api/channels/${enc(id)}`, { method: 'DELETE' }),
  testChannel: (id: string) => request<{ ok: true }>(`/api/channels/${enc(id)}/test`, { method: 'POST' }),
  rotateSecret: (id: string) => request<CreatedChannelDto>(`/api/channels/${enc(id)}/rotate-secret`, { method: 'POST' }),

  // ── Email addresses & BYOK ─────────────────────────────────────────────
  listEmails: () => request<EmailAddressDto[]>('/api/emails'),
  /** With `moveForms`, an address that's already verified is emailed a link to move its forms here, if it has any. */
  addEmail: (email: string, moveForms?: true) => request<EmailAddressDto>('/api/emails', { method: 'POST', body: { email: email.trim(), moveForms } }),
  resendEmail: (id: string) => request<EmailAddressDto>(`/api/emails/${enc(id)}/resend`, { method: 'POST' }),
  deleteEmail: (id: string) => request<void>(`/api/emails/${enc(id)}`, { method: 'DELETE' }),
  emailSettings: () => request<EmailSettingsDto>('/api/settings/email'),
  putResend: (apiKey: string, from: string) =>
    request<{ keyHint: string; from: string; restricted?: boolean }>('/api/settings/resend', { method: 'PUT', body: { apiKey: apiKey.trim(), from: from.trim() } }),
  deleteResend: () => request<void>('/api/settings/resend', { method: 'DELETE' }),
  /** Changes the sender using the stored key. */
  patchResendFrom: (from: string) => request<{ from: string; restricted?: boolean }>('/api/settings/resend', { method: 'PATCH', body: { from: from.trim() } }),
  /** Verified sending domains for the stored key. 404 `resend_not_configured` without a key. */
  resendDomains: () => request<{ restricted: boolean; domains: string[] }>('/api/settings/resend/domains'),

  // ── Admin (404 for non-admins) ─────────────────────────────────────────
  adminUsage: () => request<AdminUsageDto>('/api/admin/usage'),
  adminGrowth: () => request<AdminGrowthDto>('/api/admin/growth'),
  adminHosts: () => request<AdminHostsDto>('/api/admin/hosts'),
  adminPulse: (days: PulseRange) => request<AdminPulseDto>(`/api/admin/pulse?days=${days}`),
  adminListPulse: (days: PulseRange) => request<AdminListPulseDto>(`/api/admin/pulse/lists?days=${days}`),
  adminErrors: (status: 'open' | 'resolved' | 'all' = 'open') => request<ErrorGroupDto[]>('/api/admin/errors', { query: { status: status === 'open' ? undefined : status } }),
  resolveError: (id: string) => request<{ ok: true }>(`/api/admin/errors/${enc(id)}/resolve`, { method: 'POST' }),
  reopenError: (id: string) => request<{ ok: true }>(`/api/admin/errors/${enc(id)}/reopen`, { method: 'POST' }),
  adminReports: (status: 'open' | 'all' = 'open') => request<AdminReportDto[]>('/api/admin/reports', { query: { status: status === 'all' ? 'all' : undefined } }),
  resolveReport: (id: string) => request<{ ok: true }>(`/api/admin/reports/${enc(id)}/resolve`, { method: 'POST' }),
  disableForm: (id: string, reason: string) => request<{ ok: true }>(`/api/admin/forms/${enc(id)}/disable`, { method: 'POST', body: { reason: reason.trim() } }),
  restoreForm: (id: string) => request<{ ok: true }>(`/api/admin/forms/${enc(id)}/restore`, { method: 'POST' }),
  suspendUser: (id: string, reason: string) => request<{ ok: true }>(`/api/admin/users/${enc(id.trim())}/suspend`, { method: 'POST', body: { reason: reason.trim() } }),
  unsuspendUser: (id: string) => request<{ ok: true }>(`/api/admin/users/${enc(id.trim())}/unsuspend`, { method: 'POST' }),
  blocklist: () => request<BlocklistEntryDto[]>('/api/admin/blocklist'),
  addBlock: (entry: { type: 'ip' | 'ip_hash' | 'email' | 'email_domain' | 'site'; value: string; reason?: string; confirm?: string }) =>
    request<{ type: BlocklistType; value: string }>('/api/admin/blocklist', {
      method: 'POST',
      body: {
        type: entry.type,
        value: entry.value.trim(),
        ...(entry.reason?.trim() && { reason: entry.reason.trim() }),
        ...(entry.confirm?.trim() && { confirm: entry.confirm.trim() }),
      },
    }),
  blockImpact: (domain: string) => request<{ domain: string; bigProvider: boolean; forms: number; lists: number }>('/api/admin/blocklist/impact', { query: { domain } }),
  siteBlockImpact: (site: string) => request<{ site: string; sharedSuffix: boolean; forms: number; lists: number }>('/api/admin/blocklist/impact', { query: { site } }),
  removeBlock: (entry: { type: BlocklistType; value: string }) => request<void>('/api/admin/blocklist', { method: 'DELETE', body: { type: entry.type, value: entry.value } }),
  // The console (pages under /app/admin/…)
  adminNow: () => request<AdminNowDto>('/api/admin/now'),
  adminRefused: () => request<AdminRefusedDto>('/api/admin/refused'),
  adminSubmissionContents: (id: string, reveal = false) =>
    request<AdminSubmissionContents>(`/api/admin/submissions/${enc(id)}/contents`, { query: reveal ? { reveal: 1 } : {} }),
  pauseNewEndpoints: (on: boolean, reason?: string) =>
    request<NewEndpointsPause | null>('/api/admin/switches/new-endpoints', { method: 'PUT', body: { on, ...(reason?.trim() && { reason: reason.trim() }) } }),
  activitySubmissions: (filters: ActivityFilters, cursor?: string | null) =>
    requestPage<AdminSubmissionItem>('/api/admin/activity/submissions', { query: { ...filters, cursor, limit: 30 } }),
  activityForms: (filters: ActivityFilters, cursor?: string | null) => requestPage<AdminNewFormItem>('/api/admin/activity/forms', { query: { ...filters, cursor, limit: 30 } }),
  activitySignUps: (filters: ActivityFilters, cursor?: string | null) => requestPage<AdminSignUpItem>('/api/admin/activity/signups', { query: { ...filters, cursor, limit: 30 } }),
  offenders: (filters: ActivityFilters) => request<AdminOffendersDto>('/api/admin/activity/offenders', { query: { ...filters } }),
  bulkPreview: (filters: ActivityFilters) => request<BulkDisablePreviewDto>('/api/admin/bulk/preview', { query: { ...filters } }),
  bulkDisable: (filters: ActivityFilters, reason: string) =>
    request<BulkDisableResultDto>('/api/admin/bulk/disable', { method: 'POST', body: { filters: Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), reason: reason.trim() } }),
  adminForms: (query: { q?: string; status?: string; account?: string; kind?: string }, cursor?: string | null) =>
    requestPage<AdminFormListItem>('/api/admin/forms', { query: { ...query, cursor, limit: 30 } }),
  adminLists: (query: { q?: string; status?: string; account?: string; sort?: string }, cursor?: string | null) =>
    requestPage<AdminListListItem>('/api/admin/lists', { query: { ...query, cursor, limit: 30 } }),
  adminForm: (id: string) => request<AdminFormDetailDto>(`/api/admin/forms/${enc(id)}`),
  deleteUnclaimedForm: (id: string) => request<void>(`/api/admin/forms/${enc(id)}`, { method: 'DELETE' }),
  adminUsers: (q: string, cursor?: string | null) => requestPage<AdminUserListItem>('/api/admin/users', { query: { q, cursor, limit: 30 } }),
  adminUser: (id: string) => request<AdminUserDetailDto>(`/api/admin/users/${enc(id)}`),
  /** What these accounts and no-account owners said about finding sendm8, and what their forms were built with. */
  adminSources: (users: string[], owners: string[]) =>
    request<AdminSourcesDto>('/api/admin/sources', { query: { users: users.join(',') || undefined, owners: owners.join(',') || undefined } }),
};

/** Runs a bulk action over any number of ids, 100 at a time. Resolves with the total affected. */
export async function bulkAll(formId: string, ids: string[], action: BulkAction, opts: { keepalive?: boolean } = {}) {
  let affected = 0;
  for (let i = 0; i < ids.length; i += BULK_MAX) {
    affected += (await api.bulk(formId, ids.slice(i, i + BULK_MAX), action, opts)).affected;
  }
  return affected;
}

export type { Page };
