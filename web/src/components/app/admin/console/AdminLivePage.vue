<script setup lang="ts">
/**
 * /app/admin/live: "Right now" (is something spiking?) and the emergency switch first, since this is
 * the page to act from; then the feed: newest submissions, new forms and lists, or sign-ups to lists, with every request detail on the row (for a sign-up, only its site, IP hash and field names), filters that
 * live in the URL (so a filtered view can be shared or bookmarked), the biggest groups in the window,
 * and the bulk disable for a flood of unconfirmed no-account forms.
 */
import { computed, onMounted, reactive, ref } from 'vue';
import {
  ACTIVITY_WINDOWS,
  type ActivityFilters,
  type ActivityWindow,
  type AdminFormRef,
  type AdminNewFormItem,
  type AdminOffendersDto,
  type AdminSignUpItem,
  type AdminSubmissionItem,
  type OffenderGroup,
} from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { ago } from '../pulse';
import { formStatusTag } from '../adminRules';
import AdminFrame from './AdminFrame.vue';
import NowStrip from './NowStrip.vue';
import EmergencySwitch from './EmergencySwitch.vue';
import BlockButton from './BlockButton.vue';
import BulkDisable from './BulkDisable.vue';
import OffenderList from './OffenderList.vue';
import RequestMeta from './RequestMeta.vue';
import SubmissionContents from './SubmissionContents.vue';
import { loadBlocks } from './blocks';
import {
  bigProvider,
  countryLabel,
  domainOf,
  exactAddressBlockable,
  FILTER_LABELS,
  filtersForView,
  filtersFromQuery,
  filtersToQuery,
  formLink,
  FORM_STATUS_LABELS,
  ipShort,
  KIND_LABELS,
  kindWord,
  liveViewFrom,
  narrowed,
  SUBMISSION_STATUS_LABELS,
  submissionStatusTag,
  userLink,
  WINDOW_LABELS,
  type FilterKey,
  type LiveView,
} from './consoleRules';
import { requestSequence } from './requestSequence';

type View = LiveView;
const view = ref<View>('submissions');
const filters = reactive<ActivityFilters>({});
const draft = reactive<Record<string, string>>({});
const showFilters = ref(false);
const subs = ref<AdminSubmissionItem[]>([]);
const newForms = ref<AdminNewFormItem[]>([]);
const signUps = ref<AdminSignUpItem[]>([]);
const cursor = ref<string | null>(null);
const loading = ref(false);
const loadingMore = ref(false);
const error = ref('');
const offenders = ref<AdminOffendersDto | null>(null);
const offendersError = ref('');
const clock = ref(Date.now());

const windowValue = computed<ActivityWindow>(() => filters.window ?? '24h');
const active = computed(() => (Object.entries(filters) as [FilterKey, string][]).filter(([k, v]) => v && k !== 'window'));

function syncUrl() {
  history.replaceState(history.state, '', `${location.pathname}${filtersToQuery(filters, { view: view.value === 'submissions' ? undefined : view.value })}`);
}

/** One page of the current view's feed. */
function fetchPage(query: ActivityFilters, cursorValue?: string | null) {
  if (view.value === 'forms') return api.activityForms(query, cursorValue);
  if (view.value === 'signups') return api.activitySignUps(query, cursorValue);
  return api.activitySubmissions(query, cursorValue);
}
/** Puts a page into the current view's rows, replacing them or after them. */
function keep(data: unknown[], append: boolean) {
  const target = view.value === 'forms' ? newForms : view.value === 'signups' ? signUps : subs;
  if (append) (target.value as unknown[]).push(...data);
  else target.value = data as never;
}
const feedRows = computed<unknown[]>(() => (view.value === 'forms' ? newForms.value : view.value === 'signups' ? signUps.value : subs.value));

// Filters can change while a page is loading: only the newest request's answer is shown.
const feedSeq = requestSequence();
const offendersSeq = requestSequence();

async function load() {
  const ticket = feedSeq.start();
  loading.value = true;
  loadingMore.value = false;
  error.value = '';
  cursor.value = null;
  clock.value = Date.now();
  const query = { ...filters };
  try {
    const page = await fetchPage(query);
    if (!feedSeq.isCurrent(ticket)) return;
    keep(page.data, false);
    cursor.value = page.nextCursor;
  } catch (err) {
    if (feedSeq.isCurrent(ticket)) error.value = friendlyError(err);
  } finally {
    if (feedSeq.isCurrent(ticket)) loading.value = false;
  }
  void loadOffenders();
}

async function loadOffenders() {
  const ticket = offendersSeq.start();
  offendersError.value = '';
  try {
    // Status means different things for forms and submissions, so the groups ignore it.
    const groups = await api.offenders({ ...filters, status: undefined });
    if (offendersSeq.isCurrent(ticket)) offenders.value = groups;
  } catch (err) {
    if (offendersSeq.isCurrent(ticket)) offendersError.value = friendlyError(err);
  }
}

async function more() {
  if (!cursor.value || loadingMore.value) return;
  // Not a new request: a filter change while this page loads makes it stale.
  const ticket = feedSeq.current();
  loadingMore.value = true;
  try {
    const page = await fetchPage({ ...filters }, cursor.value);
    if (!feedSeq.isCurrent(ticket)) return;
    keep(page.data, true);
    cursor.value = page.nextCursor;
  } catch (err) {
    if (feedSeq.isCurrent(ticket)) error.value = friendlyError(err);
  } finally {
    if (feedSeq.isCurrent(ticket)) loadingMore.value = false;
  }
}

function setFilter(key: FilterKey, value: string | undefined) {
  if (value) (filters as Record<string, string>)[key] = value;
  else delete (filters as Record<string, string>)[key];
  syncUrl();
  void load();
}
function setView(next: View) {
  if (next === view.value) return;
  view.value = next;
  // Status means something different in each feed, only new forms and lists have a kind, and sign-ups keep no country.
  const kept = filtersForView(filters, next);
  for (const key of Object.keys(filters)) delete (filters as Record<string, string>)[key];
  Object.assign(filters, kept);
  syncUrl();
  void load();
}
function openFilters() {
  for (const key of ['owner', 'ip', 'country', 'site', 'status', 'account', 'kind'] as const) draft[key] = filters[key] ?? '';
  showFilters.value = !showFilters.value;
}
function applyDraft() {
  for (const key of ['owner', 'ip', 'country', 'site', 'status', 'account', 'kind'] as const) {
    const value = draft[key]?.trim();
    if (value) (filters as Record<string, string>)[key] = value;
    else delete (filters as Record<string, string>)[key];
  }
  showFilters.value = false;
  syncUrl();
  void load();
}
function clearAll() {
  for (const key of Object.keys(filters)) if (key !== 'window') delete (filters as Record<string, string>)[key];
  syncUrl();
  void load();
}

type Dim = 'inbox' | 'domain' | 'ip' | 'country' | 'site' | 'form' | 'list' | 'message';
const DIMS: { key: Dim; label: string }[] = [
  { key: 'inbox', label: 'Inbox' },
  { key: 'domain', label: 'Domain' },
  { key: 'ip', label: 'IP hash' },
  { key: 'country', label: 'Country' },
  { key: 'site', label: 'Site' },
  { key: 'form', label: 'Form' },
  { key: 'list', label: 'List' },
  { key: 'message', label: 'Message' },
];
const dim = ref<Dim>('inbox');
const FILTER_FOR: Record<Exclude<Dim, 'form' | 'list' | 'message'>, FilterKey> = { inbox: 'owner', domain: 'owner', ip: 'ip', country: 'country', site: 'site' };
const labelFor = (d: Dim) => (g: OffenderGroup) => (d === 'ip' ? ipShort(g.key) : d === 'country' ? countryLabel(g.key) : d === 'form' || d === 'list' ? (g.label ?? g.key) : g.key);
const blockFor = (d: Dim) => (g: OffenderGroup) =>
  d === 'inbox' ? { type: 'email' as const, value: g.key } : d === 'ip' ? { type: 'ip_hash' as const, value: g.key } : d === 'site' ? { type: 'site' as const, value: g.key } : null;
const pick = (key: FilterKey) => (g: OffenderGroup) => setFilter(key, g.key);
const pickForm = (g: OffenderGroup) => setFilter('form', g.key);
/** What the new-forms feed holds, as the kind filter has it: "forms and lists", or one of them. */
function feedNoun(n: number) {
  if (filters.kind === 'list') return n === 1 ? 'list' : 'lists';
  if (filters.kind === 'form') return n === 1 ? 'form' : 'forms';
  return n === 1 ? 'form or list' : 'forms and lists';
}
// A sign-up's status filter is its list's.
const statusOptions = computed(() => Object.entries(view.value === 'submissions' ? SUBMISSION_STATUS_LABELS : FORM_STATUS_LABELS));
/** Groups by list: picking one shows its sign-ups. */
const pickList = (g: OffenderGroup) => {
  if (view.value !== 'signups') setView('signups');
  setFilter('form', g.key);
};

/**
 * What can be blocked from a row: its IP hash and site, and for a no-account form the whole inbox
 * (covers every +tag, and Gmail's dots), the exact address and the domain.
 */
function targets(form: AdminFormRef, meta: { ipHash: string | null; site: string | null } | null) {
  const owner = form.owner;
  const noAccount = Boolean(owner) && !form.userId;
  const inbox = noAccount ? form.inbox : null;
  const domain = noAccount ? domainOf(owner) : '';
  return [
    meta?.ipHash ? { type: 'ip_hash' as const, value: meta.ipHash } : null,
    inbox ? { type: 'email' as const, value: inbox, label: 'Whole inbox (every +tag)' } : null,
    noAccount && exactAddressBlockable(owner, inbox) ? { type: 'email' as const, value: owner, label: 'This exact address' } : null,
    domain && !bigProvider(domain) ? { type: 'email_domain' as const, value: domain } : null,
    meta?.site ? { type: 'site' as const, value: meta.site } : null,
  ];
}

onMounted(() => {
  Object.assign(filters, filtersFromQuery(location.search));
  view.value = liveViewFrom(location.search);
  void loadBlocks();
  void load();
});
</script>

<template>
  <AdminFrame page="live" title="Live" sub="What’s happening right now, the emergency switch, and the newest activity with everything each request told us.">
    <div class="lv-now">
      <NowStrip />
      <EmergencySwitch />
    </div>
    <h2 id="lv-activity" class="office-title lv-title">Activity</h2>
    <p class="lv-intro">
      Newest first. Tap a value to filter by it.
      Only what was stored: submissions kept (including spam and held ones), forms and lists created, and sign-ups to lists. A sign-up shows
      when it came, its place on the list, the site and IP hash it came from and the names of its fields: who signed up is the owner’s, and
      isn’t shown here. Sign-ups keep no country. A request that was refused, such as one through
      Tor, from a blocked IP, inbox or site, over a limit or while new forms were paused, stores nothing, so it never appears here; nor does
      honeypot spam, or spam while load shedding is on. Country, IP hash, site and domain filters look back 7 days at most.
    </p>
    <div class="lv">
      <div class="lv-controls">
        <div class="pv-range" role="radiogroup" aria-label="What to show">
          <button type="button" role="radio" class="pv-range-btn" :class="{ 'is-on': view === 'submissions' }" :aria-checked="view === 'submissions'" @click="setView('submissions')">Submissions</button>
          <button type="button" role="radio" class="pv-range-btn" :class="{ 'is-on': view === 'forms' }" :aria-checked="view === 'forms'" @click="setView('forms')">New forms and lists</button>
          <button type="button" role="radio" class="pv-range-btn" :class="{ 'is-on': view === 'signups' }" :aria-checked="view === 'signups'" @click="setView('signups')">Sign-ups</button>
        </div>
        <div class="pv-range lv-window" role="radiogroup" aria-label="Time window">
          <button
            v-for="w in ACTIVITY_WINDOWS"
            :key="w"
            type="button"
            role="radio"
            class="pv-range-btn"
            :class="{ 'is-on': windowValue === w }"
            :aria-checked="windowValue === w"
            :aria-label="`Last ${WINDOW_LABELS[w]}`"
            @click="setFilter('window', w)"
          >
            {{ w }}
          </button>
        </div>
        <button type="button" class="btn btn-outline btn-sm" :aria-expanded="showFilters" aria-controls="lv-filters" @click="openFilters">
          <Icon name="filter" :size="16" /> Filters<span v-if="active.length" class="tabular"> · {{ active.length }}</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" :aria-disabled="loading ? 'true' : undefined" @click="load"><Icon name="refresh" :size="16" /> <span class="lv-hide">Refresh</span></button>
      </div>

      <form v-if="showFilters" id="lv-filters" class="office-panel lv-filters" novalidate @submit.prevent="applyDraft">
        <div class="field">
          <label class="field-label" for="lv-owner">Owner email or domain</label>
          <input id="lv-owner" v-model="draft.owner" class="input mono" autocomplete="off" spellcheck="false" inputmode="email" placeholder="name@gmail.com or gmail.com" />
          <p class="field-hint">An address matches its whole inbox: every +tag, and dots for Gmail.</p>
        </div>
        <div class="field">
          <label class="field-label" for="lv-ip">IP hash</label>
          <input id="lv-ip" v-model="draft.ip" class="input mono" autocomplete="off" spellcheck="false" placeholder="first 8+ characters" />
        </div>
        <div v-if="view !== 'signups'" class="field">
          <label class="field-label" for="lv-country">Country</label>
          <input id="lv-country" v-model="draft.country" class="input mono" autocomplete="off" maxlength="2" placeholder="GB, T1 (Tor)" />
        </div>
        <div class="field">
          <label class="field-label" for="lv-site">Site</label>
          <input id="lv-site" v-model="draft.site" class="input mono" autocomplete="off" spellcheck="false" inputmode="url" placeholder="example.com" />
        </div>
        <div class="field">
          <label class="field-label" for="lv-status">{{ view === 'signups' ? 'List status' : 'Status' }}</label>
          <select id="lv-status" v-model="draft.status" class="select">
            <option value="">Any</option>
            <option v-for="[value, label] in statusOptions" :key="value" :value="value">{{ label }}</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="lv-account">Account</label>
          <select id="lv-account" v-model="draft.account" class="select">
            <option value="">Either</option>
            <option value="no">No account</option>
            <option value="yes">In an account</option>
          </select>
        </div>
        <div v-if="view === 'forms'" class="field">
          <label class="field-label" for="lv-kind">Kind</label>
          <select id="lv-kind" v-model="draft.kind" class="select">
            <option value="">Forms and lists</option>
            <option value="form">Forms only</option>
            <option value="list">Lists only</option>
          </select>
        </div>
        <div class="cluster lv-filter-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="showFilters = false">Cancel</button>
          <button type="submit" class="btn btn-sm">Apply</button>
        </div>
      </form>

      <div v-if="active.length" class="lv-chips">
        <button v-for="[key, value] in active" :key="key" type="button" class="lv-chip" @click="setFilter(key, undefined)">
          <span class="muted">{{ FILTER_LABELS[key] }}</span> <span class="mono">{{ key === 'ip' ? ipShort(value) : key === 'country' ? countryLabel(value) : key === 'kind' ? `${KIND_LABELS[value as 'form' | 'list'] ?? value}s` : value }}</span>
          <Icon name="x" :size="12" /><span class="sr-only">Remove filter</span>
        </button>
        <button type="button" class="btn btn-ghost btn-xs" @click="clearAll">Clear all</button>
      </div>

      <BulkDisable v-if="view === 'forms' && narrowed(filters)" :filters="{ ...filters }" @done="load" />

      <details class="lv-offenders" open>
        <summary class="office-title">
          Top in the last {{ WINDOW_LABELS[windowValue] }}
          <span v-if="offenders" class="muted lv-total">
            {{ offenders.forms.total.toLocaleString('en-GB') }}{{ offenders.forms.capped ? '+' : '' }} new {{ feedNoun(offenders.forms.total) }} ·
            {{ offenders.submissions.total.toLocaleString('en-GB') }}{{ offenders.submissions.capped ? '+' : '' }} submission{{ offenders.submissions.total === 1 ? '' : 's' }} ·
            {{ offenders.signUps.total.toLocaleString('en-GB') }}{{ offenders.signUps.capped ? '+' : '' }} sign-up{{ offenders.signUps.total === 1 ? '' : 's' }}
          </span>
        </summary>
        <p v-if="offendersError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ offendersError }}</p>
        <div v-else-if="!offenders" class="skel" style="height: 8rem" aria-hidden="true"></div>
        <template v-else>
          <p v-if="offenders.forms.capped || offenders.submissions.capped || offenders.signUps.capped" class="lv-capped">
            Counted from the newest 5,000 forms and lists, 10,000 submissions and 10,000 sign-ups in the window.
          </p>
          <div class="pv-range lv-dims" role="radiogroup" aria-label="Group by">
            <button v-for="d in DIMS" :key="d.key" type="button" role="radio" class="pv-range-btn" :class="{ 'is-on': dim === d.key }" :aria-checked="dim === d.key" @click="dim = d.key">
              {{ d.label }}
            </button>
          </div>
          <div class="lv-groups">
            <OffenderList
              v-if="dim !== 'form' && dim !== 'list' && dim !== 'message'"
              :title="`New ${feedNoun(2)} by ${DIMS.find((d) => d.key === dim)!.label.toLowerCase()}`"
              :groups="offenders.forms[dim]"
              show-unconfirmed
              :label="labelFor(dim)"
              :filter="pick(FILTER_FOR[dim])"
              :block-as="blockFor(dim)"
            />
            <OffenderList
              v-if="dim === 'message'"
              title="Identical messages (addresses left out; held ones not counted)"
              :groups="offenders.submissions.message"
              user-text
            />
            <OffenderList
              v-else-if="dim !== 'inbox' && dim !== 'domain' && dim !== 'list'"
              :title="`Submissions by ${DIMS.find((d) => d.key === dim)!.label.toLowerCase()}`"
              :groups="offenders.submissions[dim]"
              :label="labelFor(dim)"
              :filter="dim === 'form' ? pickForm : pick(FILTER_FOR[dim])"
              :block-as="blockFor(dim)"
            />
            <OffenderList
              v-if="dim === 'list' || dim === 'ip' || dim === 'site'"
              :title="filters.country ? 'Sign-ups keep no country: take that filter off to group them' : `Sign-ups by ${DIMS.find((d) => d.key === dim)!.label.toLowerCase()} (counts only, never who)`"
              :groups="offenders.signUps[dim]"
              :label="labelFor(dim)"
              :filter="dim === 'list' ? pickList : pick(FILTER_FOR[dim])"
              :block-as="blockFor(dim)"
            />
          </div>
        </template>
      </details>

      <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
      <div v-else-if="loading && !feedRows.length" class="skel" style="height: 12rem" aria-hidden="true"></div>

      <template v-else-if="view === 'submissions'">
        <p v-if="!subs.length" class="office-empty">No submissions match in the last {{ WINDOW_LABELS[windowValue] }}.</p>
        <ul v-else role="list" class="lv-feed" :class="{ 'is-loading': loading }">
          <li v-for="s in subs" :key="s.id" class="lv-item">
            <p class="lv-top">
              <span class="tag" :class="submissionStatusTag[s.status]">{{ SUBMISSION_STATUS_LABELS[s.status] ?? s.status }}</span>
              <time class="mono muted" :datetime="new Date(s.createdAt).toISOString()" :title="new Date(s.createdAt).toISOString()">{{ ago(s.createdAt, clock) }}</time>
              <span class="lv-score muted tabular">spam {{ s.spamScore.toFixed(2) }}</span>
            </p>
            <p class="lv-owner">
              <a v-if="s.form.owner" :href="`?owner=${encodeURIComponent(s.form.owner)}&window=${windowValue}`" class="mono" @click.prevent="setFilter('owner', s.form.owner!)">{{ s.form.owner }}</a>
              <a :href="formLink(s.form.id)" class="lv-form"><span class="mono">{{ s.form.id }}</span> {{ s.form.name }}</a>
              <span class="tag" :class="formStatusTag[s.form.status]">{{ FORM_STATUS_LABELS[s.form.status] }}</span>
              <span class="tag tag-plain">{{ s.form.userId ? 'Account' : 'No account' }}</span>
            </p>
            <RequestMeta :meta="s.meta" view="submissions" />
            <SubmissionContents :id="s.id" :contents="s.contents" />
            <div class="lv-actions">
              <BlockButton :targets="targets(s.form, s.meta)" />
              <a class="btn btn-ghost btn-xs" :href="formLink(s.form.id)">Open form <Icon name="external" :size="12" /></a>
            </div>
          </li>
        </ul>
      </template>

      <template v-else-if="view === 'signups'">
        <p v-if="!signUps.length" class="office-empty">No sign-ups match in the last {{ WINDOW_LABELS[windowValue] }}.</p>
        <ul v-else role="list" class="lv-feed" :class="{ 'is-loading': loading }">
          <li v-for="p in signUps" :key="p.id" class="lv-item">
            <p class="lv-top">
              <span class="tag tag-kind-list">Sign-up</span>
              <time class="mono muted" :datetime="new Date(p.createdAt).toISOString()" :title="new Date(p.createdAt).toISOString()">{{ ago(p.createdAt, clock) }}</time>
              <span class="muted tabular">#{{ p.position.toLocaleString('en-GB') }} on the list</span>
            </p>
            <p class="lv-owner">
              <a v-if="p.list.owner && !p.list.userId" href="#" class="mono" @click.prevent="setFilter('owner', p.list.owner!)">{{ p.list.owner }}</a>
              <a v-else-if="p.list.userId" :href="userLink(p.list.userId)" class="mono">{{ p.list.owner }}</a>
              <a :href="formLink(p.list.id)" class="lv-form"><span class="mono">{{ p.list.id }}</span> {{ p.list.name }}</a>
              <span class="tag" :class="formStatusTag[p.list.status]">{{ FORM_STATUS_LABELS[p.list.status] }}</span>
              <span class="tag tag-plain">{{ p.list.userId ? 'Account' : 'No account' }}</span>
            </p>
            <dl class="lv-signup">
              <div>
                <dt>IP hash</dt>
                <dd>
                  <a v-if="p.ipHash" href="#" class="mono" :title="p.ipHash" @click.prevent="setFilter('ip', p.ipHash!)">{{ ipShort(p.ipHash) }}</a>
                  <span v-else class="muted">None</span>
                </dd>
              </div>
              <div>
                <dt>Site</dt>
                <dd>
                  <a v-if="p.site" href="#" class="mono" @click.prevent="setFilter('site', p.site!)">{{ p.site }}</a>
                  <span v-else class="muted">No page named</span>
                </dd>
              </div>
              <div>
                <dt>Fields</dt>
                <dd>
                  <span v-if="!p.fields.length" class="muted">Email and name only</span>
                  <code v-else class="mono">{{ p.fields.join(', ') }}</code>
                </dd>
              </div>
            </dl>
            <div class="lv-actions">
              <BlockButton :targets="targets(p.list, { ipHash: p.ipHash, site: p.site })" />
              <a class="btn btn-ghost btn-xs" :href="formLink(p.list.id)">Open list <Icon name="external" :size="12" /></a>
            </div>
          </li>
        </ul>
      </template>

      <template v-else>
        <p v-if="!newForms.length" class="office-empty">
          No new {{ filters.kind === 'list' ? 'lists' : filters.kind === 'form' ? 'forms' : 'forms or lists' }} match in the last {{ WINDOW_LABELS[windowValue] }}.
        </p>
        <ul v-else role="list" class="lv-feed" :class="{ 'is-loading': loading }">
          <li v-for="f in newForms" :key="f.form.id" class="lv-item">
            <p class="lv-top">
              <span class="tag" :class="f.form.kind === 'list' ? 'tag-kind-list' : 'tag-plain'">{{ KIND_LABELS[f.form.kind] }}</span>
              <span class="tag" :class="formStatusTag[f.form.status]">{{ FORM_STATUS_LABELS[f.form.status] }}</span>
              <time class="mono muted" :datetime="new Date(f.form.createdAt).toISOString()" :title="new Date(f.form.createdAt).toISOString()">{{ ago(f.form.createdAt, clock) }}</time>
              <span v-if="f.form.kind === 'list'" class="muted tabular">{{ (f.people ?? 0).toLocaleString('en-GB') }} {{ f.people === 1 ? 'person' : 'people' }} signed up</span>
              <span v-else class="muted tabular">{{ f.submissions >= 100 ? '100+' : f.submissions }} submission{{ f.submissions === 1 ? '' : 's' }}</span>
            </p>
            <p class="lv-owner">
              <a v-if="f.form.owner && !f.form.userId" href="#" class="mono" @click.prevent="setFilter('owner', f.form.owner!)">{{ f.form.owner }}</a>
              <a v-else-if="f.form.userId" :href="userLink(f.form.userId)" class="mono">{{ f.form.owner }}</a>
              <a :href="formLink(f.form.id)" class="lv-form"><span class="mono">{{ f.form.id }}</span> {{ f.form.name }}</a>
              <span class="tag tag-plain">{{ f.form.userId ? 'Account' : 'No account' }}</span>
            </p>
            <p v-if="f.form.flaggedReason" class="lv-flag"><Icon name="flag" :size="14" /> {{ f.form.flaggedReason }}</p>
            <RequestMeta v-if="f.first" :meta="f.first" view="forms" :list="f.form.kind === 'list'" />
            <p v-else-if="f.form.kind === 'list'" class="muted lv-fields">{{ f.form.userId ? 'Made in the dashboard. No sign-ups yet.' : 'No sign-ups kept.' }}</p>
            <p v-else class="muted lv-fields">Made in the dashboard: no request details.</p>
            <div class="lv-actions">
              <BlockButton :targets="targets(f.form, f.first)" />
              <a class="btn btn-ghost btn-xs" :href="formLink(f.form.id)">Open {{ kindWord(f.form.kind) }} <Icon name="external" :size="12" /></a>
            </div>
          </li>
        </ul>
      </template>

      <button v-if="cursor" type="button" class="btn btn-outline btn-sm lv-more" :aria-disabled="loadingMore ? 'true' : undefined" @click="more">
        {{ loadingMore ? 'Loading…' : 'Load more' }}
      </button>
    </div>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped src="./console.css"></style>
<style scoped>
.lv-now > :deep(.es) {
  margin-top: var(--s-5);
}
.lv-title {
  margin-top: var(--s-6);
  padding-top: var(--s-5);
  border-top: 1px solid var(--line);
  margin-bottom: var(--s-2);
}
.lv-intro {
  max-width: 70ch;
  margin-bottom: var(--s-4);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.lv {
  display: grid;
  gap: var(--s-4);
}
.lv-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
}
.lv-filters {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
}
.lv-filters > .field:first-child {
  grid-column: 1 / -1;
}
.lv-filter-actions {
  grid-column: 1 / -1;
  justify-content: flex-end;
}
.lv-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
}
.lv-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2rem;
  max-width: 100%;
  padding: 0.2rem 0.6rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--bg-sunk);
  color: var(--fg);
  font: inherit;
  font-size: var(--fs-xs);
  overflow-wrap: anywhere;
  cursor: pointer;
}
.lv-offenders {
  padding: var(--s-3) var(--s-4) var(--s-4);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}
.lv-offenders summary {
  cursor: pointer;
  min-height: 2rem;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--s-2);
}
.lv-total {
  font-weight: 400;
  font-size: var(--fs-xs);
}
.lv-capped {
  margin-top: var(--s-2);
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.lv-dims {
  display: flex;
  flex-wrap: wrap;
  margin-top: var(--s-3);
}
.lv-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--s-5) var(--s-6);
  margin-top: var(--s-3);
}
.lv-feed {
  display: grid;
  border-top: 1px solid var(--line);
  transition: opacity 0.15s;
}
.lv-feed.is-loading {
  opacity: 0.55;
}
.lv-item {
  display: grid;
  gap: var(--s-2);
  padding: var(--s-3) 0;
  border-bottom: 1px solid var(--line);
}
.lv-top,
.lv-owner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem var(--s-2);
  font-size: var(--fs-xs);
}
.lv-owner .mono {
  overflow-wrap: anywhere;
}
.lv-owner > a.mono {
  font-size: var(--fs-sm);
  font-weight: 600;
}
.lv-form {
  color: var(--fg-muted);
}
.lv-fields {
  font-size: var(--fs-2xs);
}
.lv-signup {
  display: grid;
  gap: 0.2rem;
  font-size: var(--fs-xs);
}
.lv-signup > div {
  display: grid;
  grid-template-columns: 5rem minmax(0, 1fr);
  gap: var(--s-2);
}
.lv-signup dt {
  color: var(--fg-muted);
}
.lv-signup dd {
  overflow-wrap: anywhere;
}
.lv-flag {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: var(--fs-xs);
  color: var(--signal-text);
}
.lv-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
}
.lv-more {
  justify-self: center;
}
@media (max-width: 640px) {
  .lv-groups,
  .lv-filters {
    grid-template-columns: minmax(0, 1fr);
  }
  .lv-hide {
    display: none;
  }
}
</style>
