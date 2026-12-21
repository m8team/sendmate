<script setup lang="ts">
/**
 * /app/admin/user?id=…: one account. Email, sign-up, recent sessions (time and browser; session IPs
 * aren't shown), how they heard about sendm8, their forms with volumes and their lists with people against
 * each list's cap and the account's, apart, and suspend / lift.
 */
import { computed, onMounted, ref } from 'vue';
import type { AdminSourcesDto, AdminUserDetailDto } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { friendlyError } from '../../../../lib/api/errors';
import { heardFromLabel } from '../../../../lib/heardFrom';
import { setTitle } from '../../../../lib/page';
import { ago, languageName } from '../pulse';
import { formStatusTag } from '../adminRules';
import { useAdminAction } from '../useAdminAction';
import AdminFrame from './AdminFrame.vue';
import { browserHint, fillLevel, formLink, FORM_STATUS_LABELS, ofCap } from './consoleRules';
import { builtText, loadSources } from './sources';

const id = ref('');
const detail = ref<AdminUserDetailDto | null>(null);
const error = ref('');
const clock = ref(Date.now());
const suspending = ref(false);
const reason = ref('');
const { busy, run } = useAdminAction();
const when = (at: number | null) => (at ? `${new Date(at).toISOString().replace('T', ' ').slice(0, 16)} UTC` : '—');
const formRows = computed(() => (detail.value?.forms ?? []).filter((f) => f.kind !== 'list'));
const listRows = computed(() => (detail.value?.forms ?? []).filter((f) => f.kind === 'list'));
const heard = (s: string | null) => (s ? heardFromLabel(s) : 'Not asked yet');
const sources = ref<AdminSourcesDto | null>(null);
const built = computed(() => builtText(sources.value?.users[id.value]));

async function load() {
  error.value = '';
  clock.value = Date.now();
  try {
    detail.value = await api.adminUser(id.value);
    void loadSources([{ userId: id.value, owner: null }]).then((s) => (sources.value = s));
    setTitle(`${detail.value.user.email} · Admin`);
  } catch (err) {
    error.value = friendlyError(err);
  }
}
async function suspend() {
  if (!reason.value.trim()) return document.getElementById('ud-reason')?.focus();
  if (await run('suspend', () => api.suspendUser(id.value, reason.value), 'Suspended. Their forms and lists are disabled and they’ve been signed out.')) {
    suspending.value = false;
    await load();
  }
}
async function unsuspend() {
  if (await run('unsuspend', () => api.unsuspendUser(id.value), 'Suspension lifted. Their forms and lists stay disabled until you restore them.')) await load();
}

onMounted(() => {
  id.value = new URLSearchParams(location.search).get('id')?.trim() ?? '';
  if (id.value) void load();
  else error.value = 'No user id in the address.';
});
</script>

<template>
  <AdminFrame page="users" :title="detail?.user.email ?? 'User'" :sub="detail ? `${detail.user.name} · ${detail.user.id}` : undefined">
    <p v-if="error" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ error }}</p>
    <div v-else-if="!detail" class="skel" style="height: 16rem" aria-hidden="true"></div>
    <div v-else class="ud">
      <section class="office-section" aria-labelledby="ud-about">
        <h2 id="ud-about" class="office-title">Account</h2>
        <dl class="kv">
          <dt>Email</dt>
          <dd class="mono">{{ detail.user.email }} <span v-if="!detail.user.emailVerified" class="tag tag-warn">Unverified</span></dd>
          <dt>Status</dt>
          <dd>
            <span v-if="detail.suspension" class="tag tag-signal">Suspended {{ ago(detail.suspension.createdAt, clock) }}</span>
            <span v-else class="tag tag-ok">Active</span>
            <span v-if="detail.suspension?.reason"> “{{ detail.suspension.reason }}”</span>
          </dd>
          <dt>Signed up</dt>
          <dd>{{ when(detail.user.createdAt) }} ({{ ago(detail.user.createdAt, clock) }})</dd>
          <dt>Signs in with</dt>
          <dd>{{ detail.providers.join(', ') || '—' }}</dd>
          <dt>Heard about us</dt>
          <dd>{{ heard(detail.heardFrom) }}<template v-if="detail.heardFromDetail">: {{ detail.heardFromDetail }}</template></dd>
          <dt>Built with</dt>
          <dd :title="built ? 'From the page hosts of their newest submissions and sign-ups' : undefined">{{ built || (sources ? 'Nothing we recognise' : '…') }}</dd>
          <dt>Language</dt>
          <dd>{{ detail.locale ? languageName(detail.locale) : 'Not set' }}</dd>
          <dt>Other addresses</dt>
          <dd>
            <span v-if="!detail.addresses.length" class="muted">None</span>
            <span v-for="a in detail.addresses" :key="a.email" class="ud-address mono">{{ a.email }}<span v-if="!a.verifiedAt" class="muted"> (unverified)</span></span>
          </dd>
        </dl>
        <div class="ud-actions">
          <button v-if="detail.suspension" type="button" class="btn btn-outline btn-sm" :aria-disabled="busy.unsuspend ? 'true' : undefined" @click="unsuspend"><Icon name="refresh" :size="16" /> Lift suspension</button>
          <button v-else-if="!suspending" type="button" class="btn btn-danger btn-sm" @click="suspending = true"><Icon name="lock" :size="16" /> Suspend…</button>
        </div>
        <form v-if="suspending" class="ud-reason" novalidate @submit.prevent="suspend">
          <label class="field-label" for="ud-reason">Why? Their forms and lists are disabled with this reason and they’re signed out.</label>
          <input id="ud-reason" v-model="reason" class="input" maxlength="200" placeholder="phishing kit" />
          <div class="cluster">
            <button type="button" class="btn btn-ghost btn-sm" @click="suspending = false">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="busy.suspend ? 'true' : undefined">Suspend</button>
          </div>
        </form>
      </section>

      <section class="office-section" aria-labelledby="ud-sessions">
        <h2 id="ud-sessions" class="office-title">Recent sessions</h2>
        <p v-if="!detail.sessions.length" class="office-empty">No sessions.</p>
        <ul v-else role="list" class="ud-list">
          <li v-for="s in detail.sessions" :key="s.createdAt">
            <span>Active {{ ago(s.updatedAt, clock) }} · started {{ when(s.createdAt) }}</span>
            <span class="muted">{{ browserHint(s.userAgent) }}</span>
            <span v-if="s.userAgent" class="mono ud-ua">{{ s.userAgent }}</span>
          </li>
        </ul>
      </section>

      <section class="office-section" aria-labelledby="ud-forms">
        <h2 id="ud-forms" class="office-title">Forms ({{ formRows.length }})</h2>
        <p v-if="!formRows.length" class="office-empty">No forms.</p>
        <div v-else class="table-wrap">
          <table class="table office-stack">
            <caption class="sr-only">Forms, with submissions this month and in the last 30 days</caption>
            <thead>
              <tr>
                <th scope="col">Form</th>
                <th scope="col">Status</th>
                <th scope="col" class="num">Month</th>
                <th scope="col" class="num">30 days</th>
                <th scope="col">Last</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in formRows" :key="f.id">
                <td>
                  <a :href="formLink(f.id)">{{ f.name }}</a><br />
                  <span class="mono muted ud-id">{{ f.id }} · {{ f.channels }} channel{{ f.channels === 1 ? '' : 's' }}</span>
                </td>
                <td data-label="Status"><span class="tag" :class="formStatusTag[f.status]">{{ FORM_STATUS_LABELS[f.status] }}</span></td>
                <td class="num tabular" data-label="Month">{{ f.submissionsMonth }}</td>
                <td class="num tabular" data-label="30 days">{{ f.submissions30d }}</td>
                <td class="muted" data-label="Last">{{ f.lastSubmissionAt ? ago(f.lastSubmissionAt, clock) : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="office-section" aria-labelledby="ud-lists">
        <h2 id="ud-lists" class="office-title">Lists ({{ listRows.length }})</h2>
        <p v-if="listRows.length" class="ud-total tabular">
          {{ ofCap(detail.lists.people, detail.lists.cap) }} people across their lists, the most an account’s lists can hold together<span
            v-if="fillLevel(detail.lists.people, detail.lists.cap) !== 'ok'"
            class="tag ud-fill"
            :class="fillLevel(detail.lists.people, detail.lists.cap) === 'full' ? 'tag-signal' : 'tag-warn'"
            >{{ fillLevel(detail.lists.people, detail.lists.cap) === 'full' ? 'Full' : 'Near the cap' }}</span
          >. Counts only: who signed up is theirs.
        </p>
        <p v-if="!listRows.length" class="office-empty">No lists.</p>
        <div v-else class="table-wrap">
          <table class="table office-stack">
            <caption class="sr-only">Lists, with people against each list's cap and sign-ups in the last 7 days</caption>
            <thead>
              <tr>
                <th scope="col">List</th>
                <th scope="col">Status</th>
                <th scope="col" class="num">People</th>
                <th scope="col" class="num">7 days</th>
                <th scope="col">Newest</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in listRows" :key="f.id">
                <td>
                  <a :href="formLink(f.id)">{{ f.name }}</a><br />
                  <span class="mono muted ud-id">{{ f.id }}</span>
                </td>
                <td data-label="Status"><span class="tag" :class="formStatusTag[f.status]">{{ FORM_STATUS_LABELS[f.status] }}</span></td>
                <td class="num tabular" data-label="People">
                  {{ ofCap(f.people ?? 0, f.cap ?? 0) }}<span v-if="fillLevel(f.people ?? 0, f.cap ?? 0) !== 'ok'" class="muted">
                    · {{ fillLevel(f.people ?? 0, f.cap ?? 0) === 'full' ? 'full' : 'near cap' }}</span
                  >
                </td>
                <td class="num tabular" data-label="7 days">{{ (f.signUps7d ?? 0).toLocaleString('en-GB') }}</td>
                <td class="muted" data-label="Newest">{{ f.lastSignUpAt ? ago(f.lastSignUpAt, clock) : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </AdminFrame>
</template>

<style scoped src="../admin-section.css"></style>
<style scoped src="./console.css"></style>
<style scoped>
.ud {
  display: grid;
  gap: var(--s-6);
}
.ud .office-title {
  margin-bottom: var(--s-3);
}
.ud-address {
  display: block;
}
.ud-actions {
  display: flex;
  gap: var(--s-2);
  margin-top: var(--s-4);
}
.ud-reason {
  display: grid;
  gap: var(--s-2);
  max-width: 26rem;
  margin-top: var(--s-3);
}
.ud-list {
  display: grid;
  gap: var(--s-3);
  font-size: var(--fs-xs);
}
.ud-list li {
  display: grid;
  gap: 0.1rem;
}
.ud-ua {
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}
.ud-id {
  font-size: var(--fs-2xs);
}
.ud-total {
  margin-bottom: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.ud-fill {
  margin-inline-start: var(--s-2);
}
</style>
