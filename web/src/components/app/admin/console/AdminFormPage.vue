<script setup lang="ts">
/**
 * /app/admin/form?id=…: one form in full. Owner (linked account if any), status and why, channel
 * labels (never secrets), counts, reports, recent submissions with every request detail, and the
 * actions: disable, restore, block the owner, delete a no-account form.
 *
 * A sign-up list gets the same page with its own figures, under the Lists tab: people on it against its cap
 * (and its account's), sign-ups per day, the sites they came from and its newest sign-ups (time, place, site,
 * IP hash and field names), in place of submissions and channels it never has. Never who signed up.
 */
import { computed, onMounted, ref } from 'vue';
import type { AdminFormDetailDto, AdminSignUpItem, AdminSourcesDto, AdminSubmissionItem } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { setCrumb, setTitle } from '../../../../lib/page';
import { ago, longDay, shortDay } from '../pulse';
import Columns from '../charts/Columns.vue';
import BarList from '../charts/BarList.vue';
import { formStatusTag, reasonTag } from '../adminRules';
import { useAdminAction } from '../useAdminAction';
import AdminFrame from './AdminFrame.vue';
import BlockButton from './BlockButton.vue';
import RequestMeta from './RequestMeta.vue';
import SubmissionContents from './SubmissionContents.vue';
import { singleFlight } from './singleFlight';
import { loadBlocks } from './blocks';
import { loadSources, sourceFor } from './sources';
import SourceLine from './SourceLine.vue';
import {
  bigProvider,
  domainOf,
  exactAddressBlockable,
  fillLevel,
  FORM_STATUS_LABELS,
  ipShort,
  KIND_LABELS,
  kindCrumbs,
  kindTab,
  kindWord,
  liveLink,
  noRequestNote,
  ofCap,
  SUBMISSION_STATUS_LABELS,
  submissionStatusTag,
  userLink,
} from './consoleRules';

const id = ref('');
const detail = ref<AdminFormDetailDto | null>(null);
/** What the owner said about finding sendm8, and what their forms were built with. */
const sources = ref<AdminSourcesDto | null>(null);
const subs = ref<AdminSubmissionItem[]>([]);
/** A list's newest sign-ups: when, its place, site, IP hash and field names. Never who. */
const signUps = ref<AdminSignUpItem[]>([]);
const cursor = ref<string | null>(null);
const error = ref('');
const clock = ref(Date.now());
const disabling = ref(false);
const disableReason = ref('');
const deleting = ref(false);
const deleteConfirm = ref('');
const deleted = ref(false);
const { busy, run } = useAdminAction();

const form = computed(() => detail.value?.form);
const noAccount = computed(() => Boolean(form.value && !form.value.userId));
const list = computed(() => detail.value?.list ?? null);
/** "form" or "list", for the page's own wording. */
const word = computed(() => kindWord(form.value?.kind));
const n = (value: number) => value.toLocaleString('en-GB');
const signUpsChart = computed(() => (list.value?.daily ?? []).map((d) => ({ key: d.day, label: shortDay(d.day), values: [d.signUps] })));
const sites = computed(() => (list.value?.sites ?? []).map((s) => ({ label: s.site, value: s.signUps })));
const when = (at: number | null) => (at ? `${new Date(at).toISOString().replace('T', ' ').slice(0, 16)} UTC` : '—');

async function load() {
  error.value = '';
  clock.value = Date.now();
  let d: AdminFormDetailDto;
  try {
    d = await api.adminForm(id.value);
  } catch (err) {
    error.value = friendlyError(err);
    return;
  }
  // A list has sign-ups, not submissions: the feed follows the kind. A feed that
  // fails says so under its table and leaves the rest of the page up.
  moreError.value = '';
  try {
    if (d.list) {
      const page = await api.activitySignUps(SIGN_UPS_QUERY(id.value));
      signUps.value = page.data;
      cursor.value = page.nextCursor;
    } else {
      const page = await api.activitySubmissions({ form: id.value });
      subs.value = page.data;
      cursor.value = page.nextCursor;
    }
  } catch (err) {
    moreError.value = friendlyError(err);
  }
  detail.value = d;
  void loadSources([{ userId: d.user?.id ?? null, owner: d.form.owner }]).then((s) => (sources.value = s));
  setTitle(`${d.form.owner ?? d.form.name} · Admin`);
  const [section, here] = kindCrumbs(d.form.kind);
  setCrumb(1, section.label, section.href);
  setCrumb(2, here.label);
}
/** A list's sign-ups feed: its last 30 days, the widest window the feed reads. */
const SIGN_UPS_QUERY = (form: string) => ({ form, window: '30d' as const });
const moreError = ref('');
const loadingMore = ref(false);
/** The next page of submissions. A second tap while it loads joins the first, so no page is added twice. */
const more = singleFlight(async () => {
  if (!cursor.value) return;
  moreError.value = '';
  loadingMore.value = true;
  try {
    if (list.value) {
      const page = await api.activitySignUps(SIGN_UPS_QUERY(id.value), cursor.value);
      signUps.value.push(...page.data);
      cursor.value = page.nextCursor;
    } else {
      const page = await api.activitySubmissions({ form: id.value }, cursor.value);
      subs.value.push(...page.data);
      cursor.value = page.nextCursor;
    }
  } catch (err) {
    moreError.value = friendlyError(err);
  } finally {
    loadingMore.value = false;
  }
});
async function disable() {
  if (!disableReason.value.trim()) return document.getElementById('fd-reason')?.focus();
  if (await run('disable', () => api.disableForm(id.value, disableReason.value), list.value ? 'List disabled. It takes no more sign-ups.' : 'Form disabled.')) {
    disabling.value = false;
    await load();
  }
}
/** Nothing wrong with the form itself, only messages held for review: the same action, named for what it does. */
const heldOnly = computed(() => Boolean(detail.value && !list.value && detail.value.form.status !== 'disabled' && !detail.value.form.flaggedReason && detail.value.counts.held > 0));
async function restore() {
  const done = heldOnly.value ? 'Held messages let through. An owner who hasn’t confirmed is asked to first.' : list.value ? 'List restored. It takes sign-ups again and its reports were resolved.' : 'Form restored. Held submissions went to its inbox and its reports were resolved.';
  if (await run('restore', () => api.restoreForm(id.value), done)) await load();
}
async function remove() {
  if (deleteConfirm.value.trim() !== id.value) return document.getElementById('fd-delete')?.focus();
  if (await run('delete', () => api.deleteUnclaimedForm(id.value), list.value ? 'List deleted.' : 'Form deleted.')) deleted.value = true;
}

onMounted(() => {
  id.value = new URLSearchParams(location.search).get('id')?.trim() ?? '';
  void loadBlocks();
  if (id.value) void load();
  else error.value = 'No form id in the address.';
});
</script>

<template>
  <AdminFrame :page="form ? kindTab(form.kind) : undefined" :title="form ? (form.owner ?? form.name) : 'Form'" :sub="form ? `${form.name} · ${form.id}` : undefined">
    <p v-if="deleted" class="notice notice-ok" role="status">
      Deleted. <a :href="kindCrumbs(form?.kind)[0].href">Back to {{ list ? 'lists' : 'forms' }}</a>
    </p>
    <p v-else-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="!detail || !form" class="skel" style="height: 16rem" aria-hidden="true"></div>
    <div v-else class="fd">
      <section class="office-section" aria-labelledby="fd-about">
        <h2 id="fd-about" class="office-title">About</h2>
        <dl class="kv">
          <dt>Kind</dt>
          <dd>
            <span class="tag" :class="form.kind === 'list' ? 'tag-kind-list' : 'tag-plain'">{{ KIND_LABELS[form.kind] }}</span>
            <span class="muted">{{ form.kind === 'list' ? 'takes sign-ups at' : 'takes submissions at' }} <span class="mono">/{{ form.kind === 'list' ? 'l' : 'f' }}/{{ form.id }}</span></span>
          </dd>
          <dt>Status</dt>
          <dd>
            <span class="tag" :class="formStatusTag[form.status]">{{ FORM_STATUS_LABELS[form.status] }}</span>
            <span v-if="form.flaggedReason" class="fd-flag"><Icon name="flag" :size="14" /> {{ form.flaggedReason }}</span>
          </dd>
          <dt>Owner</dt>
          <dd>
            <template v-if="detail.user">
              <a :href="userLink(detail.user.id)">{{ detail.user.email }}</a> · account {{ detail.user.name }}, joined {{ ago(detail.user.createdAt, clock) }}
              <span v-if="detail.user.suspended" class="tag tag-signal">Suspended</span>
            </template>
            <template v-else-if="form.owner">
              <a :href="liveLink({ owner: form.owner, window: '30d' }, 'forms')">{{ form.owner }}</a> · no account
              <span v-if="detail.blocked.email" class="tag tag-signal">Address blocked</span>
              <span v-if="detail.blocked.domain" class="tag tag-signal">Domain blocked</span>
            </template>
            <span v-else class="muted">None</span>
            <SourceLine class="fd-source" :info="sourceFor(sources, { userId: detail.user?.id ?? null, owner: form.owner })" />
          </dd>
          <template v-if="detail.address">
            <dt>Confirmation</dt>
            <dd>
              <template v-if="detail.address.confirmedAt">Confirmed {{ when(detail.address.confirmedAt) }}</template>
              <template v-else>Not confirmed · last email {{ when(detail.address.confirmationSentAt) }}<template v-if="detail.address.remindedAt"> · reminded {{ when(detail.address.remindedAt) }}</template></template>
            </dd>
          </template>
          <dt>Created</dt>
          <dd>{{ when(form.createdAt) }} ({{ ago(form.createdAt, clock) }})</dd>
          <template v-if="list">
            <dt>People</dt>
            <dd>
              {{ ofCap(list.people, list.cap) }} it can hold<span v-if="list.people >= list.cap" class="tag tag-signal fd-full">Full</span
              ><span v-else-if="fillLevel(list.people, list.cap) === 'near'" class="tag tag-warn fd-full">Near its cap</span>
            </dd>
            <template v-if="list.account">
              <dt>Account’s lists</dt>
              <dd>
                {{ ofCap(list.account.people, list.account.cap) }} across its {{ n(list.account.lists) }} {{ list.account.lists === 1 ? 'list' : 'lists' }}<span
                  v-if="fillLevel(list.account.people, list.account.cap) !== 'ok'"
                  class="tag fd-full"
                  :class="fillLevel(list.account.people, list.account.cap) === 'full' ? 'tag-signal' : 'tag-warn'"
                  >{{ fillLevel(list.account.people, list.account.cap) === 'full' ? 'Full' : 'Near its cap' }}</span
                >
              </dd>
            </template>
            <dt>Sign-ups</dt>
            <dd>
              {{ n(list.last24h) }} in the last 24 hours · {{ n(list.last7d) }} in the last 7 days<template v-if="list.lastSignUpAt"> · last {{ ago(list.lastSignUpAt, clock) }}</template>
            </dd>
          </template>
          <template v-else>
            <dt>Submissions</dt>
            <dd>
              {{ detail.counts.ok }} delivered · {{ detail.counts.spam }} spam · {{ detail.counts.held }} held · {{ detail.counts.pending_challenge }} challenged · {{ detail.counts.month }} this month
            </dd>
            <dt>Channels</dt>
            <dd>
              <span v-if="!detail.channels.length" class="muted">{{ noAccount ? 'Email to the owner address' : 'None' }}</span>
              <span v-for="ch in detail.channels" :key="ch.id" class="fd-channel"><span class="tag tag-plain" :class="`is-${ch.type}`">{{ ch.type }}</span> {{ ch.label }}<span v-if="!ch.enabled" class="muted"> (off)</span></span>
            </dd>
          </template>
          <dt>Allowed sites</dt>
          <dd>
            <span v-if="!form.allowedOrigins.length" class="muted">Any</span>
            <span v-else>{{ form.allowedOrigins.join(', ') }}</span>
          </dd>
          <template v-if="form.redirectUrl">
            <dt>Redirect</dt>
            <dd class="mono">{{ form.redirectUrl }}</dd>
          </template>
          <template v-if="form.locale">
            <dt>Language</dt>
            <dd>{{ form.locale }}</dd>
          </template>
          <template v-if="form.reviewedAt">
            <dt>Reviewed</dt>
            <dd>{{ when(form.reviewedAt) }}</dd>
          </template>
        </dl>

        <div class="fd-actions">
          <button v-if="form.status !== 'disabled' && !disabling" type="button" class="btn btn-danger btn-sm" @click="disabling = true"><Icon name="lock" :size="16" /> Disable</button>
          <button v-if="form.status === 'disabled' || form.flaggedReason || heldOnly" type="button" class="btn btn-outline btn-sm" :aria-disabled="busy.restore ? 'true' : undefined" @click="restore">
            <Icon name="refresh" :size="16" /> {{ heldOnly ? 'Let held messages through' : 'Restore' }}
          </button>
          <BlockButton
            v-if="noAccount && form.owner"
            label="Block owner"
            :targets="[
              form.inbox && { type: 'email', value: form.inbox, label: 'Whole inbox (every +tag)' },
              exactAddressBlockable(form.owner, form.inbox) && { type: 'email', value: form.owner, label: 'This exact address' },
              !bigProvider(domainOf(form.owner)) && { type: 'email_domain', value: domainOf(form.owner) },
            ]"
          />
          <a class="btn btn-ghost btn-sm" :href="liveLink({ form: form.id, window: '30d' }, form.kind === 'list' ? 'signups' : undefined)">Activity</a>
        </div>
        <form v-if="disabling" class="fd-reason" novalidate @submit.prevent="disable">
          <label class="field-label" for="fd-reason">Why disable it? The owner sees this on their {{ word }}.</label>
          <input id="fd-reason" v-model="disableReason" class="input" maxlength="200" placeholder="phishing: collects bank logins" />
          <div class="cluster">
            <button type="button" class="btn btn-ghost btn-sm" @click="disabling = false">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="busy.disable ? 'true' : undefined">Disable {{ word }}</button>
          </div>
        </form>
      </section>

      <section v-if="detail.reports.length" class="office-section" aria-labelledby="fd-reports">
        <h2 id="fd-reports" class="office-title">Reports</h2>
        <ul role="list" class="fd-reports">
          <li v-for="r in detail.reports" :key="r.id">
            <span class="tag" :class="reasonTag[r.reason]">{{ r.reason }}</span>
            <span v-if="r.resolvedAt" class="tag tag-ok">Resolved</span>
            <span class="muted">{{ ago(r.createdAt, clock) }}</span>
            <span v-if="r.details">“{{ r.details }}”</span>
            <span v-if="r.reporterEmail" class="muted">by {{ r.reporterEmail }}</span>
          </li>
        </ul>
      </section>

      <section v-if="list" class="office-section fd-list" aria-labelledby="fd-signups">
        <h2 id="fd-signups" class="office-title">Sign-ups</h2>
        <p class="fd-help">Counts only. Who signed up is the owner’s, and isn’t shown here. sendm8 never emails the people on a list.</p>
        <div class="fd-list-charts">
          <Columns title="Sign-ups per day, last 14 days" :series="[{ name: 'Sign-ups', color: 'var(--series-1)' }]" :rows="signUpsChart" :height="100" :format="longDay" />
          <BarList title="Sites people signed up from" :rows="sites" empty="No sign-up named a website." />
        </div>
      </section>

      <section v-if="list" class="office-section" aria-labelledby="fd-recent">
        <h2 id="fd-recent" class="office-title">Newest sign-ups · 30 days</h2>
        <p class="fd-help">When, its place on the list, the site and IP hash it came from, and the names of the fields it sent. Who signed up, and what they typed, is the owner’s.</p>
        <p v-if="!signUps.length" class="office-empty">No sign-ups in the last 30 days.</p>
        <div v-else class="table-wrap">
          <table class="table office-stack fd-signups">
            <caption class="sr-only">This list's newest sign-ups, without who signed up</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col" class="num">Place</th>
                <th scope="col">Site</th>
                <th scope="col">IP hash</th>
                <th scope="col">Fields</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in signUps" :key="p.id">
                <td><time :datetime="new Date(p.createdAt).toISOString()" :title="new Date(p.createdAt).toISOString()">{{ ago(p.createdAt, clock) }}</time></td>
                <td class="num tabular" data-label="Place">#{{ n(p.position) }}</td>
                <td data-label="Site">
                  <a v-if="p.site" :href="liveLink({ site: p.site, window: '7d' }, 'signups')" class="fd-wrap">{{ p.site }}</a>
                  <span v-else class="muted">None named</span>
                </td>
                <td data-label="IP hash">
                  <a v-if="p.ipHash" :href="liveLink({ ip: p.ipHash, window: '7d' }, 'signups')" class="mono" :title="p.ipHash">{{ ipShort(p.ipHash) }}</a>
                  <span v-else class="muted">None</span>
                </td>
                <td data-label="Fields">
                  <span v-if="!p.fields.length" class="muted">Email and name only</span>
                  <code v-else class="mono fd-wrap">{{ p.fields.join(', ') }}</code>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="moreError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ moreError }}</p>
        <button v-if="cursor" type="button" class="btn btn-outline btn-sm fd-more" :aria-disabled="loadingMore ? 'true' : undefined" @click="more">{{ moreError ? 'Try again' : 'Load more' }}</button>
      </section>

      <section v-if="list" class="office-section" aria-labelledby="fd-fields">
        <h2 id="fd-fields" class="office-title">What its form asks for</h2>
        <p class="fd-help">
          Field names only, besides email and name, from its newest 500 sign-ups. What people typed is the owner’s, and isn’t shown here.
        </p>
        <p v-if="list.refusedFields.length" class="fd-alert" role="alert">
          <Icon name="alert" :size="16" />
          <span>
            Its form sent password-like fields. sendm8 refuses those and never keeps them, but a waitlist has no reason to ask for them: look at
            the page it’s on for phishing.
          </span>
        </p>
        <p v-if="!list.fields.length && !list.refusedFields.length" class="office-empty">Nothing besides an email address and a name.</p>
        <ul v-else role="list" class="fd-fields">
          <li v-for="f in list.refusedFields" :key="`refused:${f.name}`">
            <code class="mono">{{ f.name }}</code>
            <span class="tag tag-signal">Refused, not kept</span>
            <span class="fd-field-n">sent by {{ n(f.signUps) }} {{ f.signUps === 1 ? 'sign-up' : 'sign-ups' }} in the last 30 days</span>
          </li>
          <li v-for="f in list.fields" :key="f.name">
            <code class="mono">{{ f.name }}</code>
            <span v-if="f.watch" class="tag tag-warn">Worth a look</span>
            <span class="fd-field-n">in {{ n(f.signUps) }} of the newest sign-ups</span>
          </li>
        </ul>
        <p v-if="list.fields.some((f) => f.watch)" class="fd-help fd-help-after">
          “Worth a look” marks a name a waitlist rarely needs, such as a one-time code, a security answer, or identity or bank details. It’s kept
          for the owner like any other field.
        </p>
      </section>

      <section v-else class="office-section" aria-labelledby="fd-subs">
        <h2 id="fd-subs" class="office-title">Recent submissions</h2>
        <template v-if="!subs.length && detail.opener">
          <p class="office-empty">None stored. A test post opened this endpoint, which stores no message. The request that opened it:</p>
          <div class="fd-sub">
            <RequestMeta :meta="detail.opener" />
            <div>
              <BlockButton :targets="[detail.opener.ipHash && { type: 'ip_hash', value: detail.opener.ipHash }, detail.opener.site && { type: 'site', value: detail.opener.site }]" />
            </div>
          </div>
        </template>
        <p v-else-if="!subs.length" class="office-empty">{{ noRequestNote(form.madeVia, form) }}</p>
        <ul v-else role="list" class="fd-subs">
          <li v-for="s in subs" :key="s.id" class="fd-sub">
            <p class="fd-sub-top">
              <span class="tag" :class="submissionStatusTag[s.status]">{{ SUBMISSION_STATUS_LABELS[s.status] ?? s.status }}</span>
              <time class="muted" :title="new Date(s.createdAt).toISOString()">{{ ago(s.createdAt, clock) }}</time>
            </p>
            <SubmissionContents :id="s.id" :contents="s.contents" />
            <RequestMeta :meta="s.meta" />
            <div>
              <BlockButton :targets="[s.meta.ipHash && { type: 'ip_hash', value: s.meta.ipHash }, s.meta.site && { type: 'site', value: s.meta.site }]" />
            </div>
          </li>
        </ul>
        <p v-if="moreError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ moreError }}</p>
        <button v-if="cursor" type="button" class="btn btn-outline btn-sm" :aria-disabled="loadingMore ? 'true' : undefined" @click="more">{{ moreError ? 'Try again' : 'Load more' }}</button>
      </section>

      <section v-if="noAccount" class="office-section" aria-labelledby="fd-delete-title">
        <h2 id="fd-delete-title" class="office-title">Delete</h2>
        <p v-if="list" class="fd-help">
          Deletes the list and everyone on it, the way an owner’s own delete does. Usually disabling is better: a disabled endpoint keeps
          its address taken, so the same address can’t be opened again, and its history stays here.
        </p>
        <p v-else class="fd-help">
          Deletes the form, its submissions and stored files, the way an owner’s own delete does. Usually disabling is better: a disabled
          endpoint keeps its address taken, so the same address can’t be opened again, and its history stays here.
        </p>
        <form v-if="deleting" class="fd-reason" novalidate @submit.prevent="remove">
          <label class="field-label" for="fd-delete">Type the {{ word }} id <span class="mono">{{ form.id }}</span> to confirm</label>
          <input id="fd-delete" v-model="deleteConfirm" class="input mono" autocomplete="off" spellcheck="false" />
          <div class="cluster">
            <button type="button" class="btn btn-ghost btn-sm" @click="deleting = false">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="deleteConfirm.trim() !== form.id || busy.delete ? 'true' : undefined">Delete for good</button>
          </div>
        </form>
        <button v-else type="button" class="btn btn-danger btn-sm" @click="deleting = true"><Icon name="trash" :size="16" /> Delete…</button>
      </section>
    </div>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped src="./console.css"></style>
<style scoped>
.fd {
  display: grid;
  gap: var(--s-6);
}
.fd .office-title {
  margin-bottom: var(--s-3);
}
.fd-source {
  display: block;
  margin-top: 0.2rem;
  font-size: var(--fs-xs);
}
.fd-flag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-inline-start: var(--s-2);
  color: var(--signal-text);
}
.fd-full {
  margin-inline-start: var(--s-2);
}
.fd-alert {
  display: flex;
  gap: var(--s-2);
  align-items: flex-start;
  max-width: 60ch;
  margin-bottom: var(--s-3);
  color: var(--signal-text);
  font-weight: 600;
}
.fd-alert svg {
  flex: none;
  margin-top: 0.2em;
}
.fd-fields {
  display: grid;
  gap: var(--s-2);
}
.fd-fields li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-1) var(--s-2);
  min-width: 0;
}
.fd-fields code {
  overflow-wrap: anywhere;
}
.fd-field-n {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.fd-help-after {
  margin-top: var(--s-3);
  margin-bottom: 0;
}
.fd-list-charts {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: var(--s-5);
  align-items: start;
}
@media (max-width: 720px) {
  .fd-list-charts {
    grid-template-columns: minmax(0, 1fr);
  }
}
.fd-signups {
  font-size: var(--fs-xs);
}
.fd-wrap {
  overflow-wrap: anywhere;
}
.fd-more {
  margin-top: var(--s-3);
}
.fd-channel {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-block-end: var(--s-1);
  margin-inline-end: var(--s-3);
}
.fd-channel .is-email {
  --strand: var(--strand-email);
}
.fd-channel .is-discord {
  --strand: var(--strand-discord);
}
.fd-channel .is-slack {
  --strand: var(--strand-slack);
}
.fd-channel .is-telegram {
  --strand: var(--strand-telegram);
}
.fd-channel .is-webhook {
  --strand: var(--strand-webhook);
}
.fd-channel .tag {
  margin-inline-end: 0;
  background: var(--strand);
  color: var(--on-strand);
}
.fd-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  margin-top: var(--s-4);
}
.fd-reason {
  display: grid;
  gap: var(--s-2);
  max-width: 26rem;
  margin-top: var(--s-3);
}
.fd-reports {
  display: grid;
  gap: var(--s-2);
}
.fd-reports li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
  font-size: var(--fs-xs);
}
.fd-subs {
  display: grid;
  border-top: 1px solid var(--line);
  margin-bottom: var(--s-3);
}
.fd-sub {
  display: grid;
  gap: var(--s-2);
  padding: var(--s-3) 0;
  border-bottom: 1px solid var(--line);
}
.fd-sub-top {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  font-size: var(--fs-xs);
}
.fd-help {
  max-width: 60ch;
  margin-bottom: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
</style>
