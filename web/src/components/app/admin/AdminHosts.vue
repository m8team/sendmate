<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { AdminHostsDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { api } from '../../../lib/api/endpoints';
import { friendlyError } from '../../../lib/api/errors';

/**
 * Where forms and lists are hosted: non-spam submissions and distinct forms by the referrer's host (AI
 * builders, static hosts, custom domains), and, apart, sign-ups and distinct lists by the page each sign-up
 * came from. Numbers to show the platforms we integrate with.
 */
const hosts = ref<AdminHostsDto | null>(null);
const loadError = ref('');

async function load() {
  loadError.value = '';
  try {
    hosts.value = await api.adminHosts();
  } catch (err) {
    loadError.value = friendlyError(err);
  }
}

const n = (value: number) => value.toLocaleString('en-GB');

onMounted(load);
</script>

<template>
  <section class="office-section" aria-labelledby="office-hosts">
    <div class="office-bar">
      <h2 id="office-hosts" class="office-title">Where forms and lists are hosted</h2>
      <button type="button" class="btn btn-ghost btn-xs" @click="load"><Icon name="refresh" :size="14" /> Refresh</button>
    </div>

    <p v-if="loadError" class="field-error" role="alert"><Icon name="alert" :size="14" /> {{ loadError }}</p>
    <div v-else-if="!hosts" class="skel" style="height: 7rem" aria-hidden="true"></div>
    <template v-else>
    <h3 class="label hosts-sub">Forms</h3>
    <div class="table-wrap">
      <table class="table office-stack">
        <caption class="sr-only">Submissions and forms by where the form is hosted, excluding spam</caption>
        <thead>
          <tr>
            <th scope="col">Host</th>
            <th scope="col" class="num">Forms · 30d</th>
            <th scope="col" class="num">Submissions · 30d</th>
            <th scope="col" class="num">Forms · all time</th>
            <th scope="col" class="num">Submissions · all time</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="g in hosts.groups" :key="g.group" :class="{ muted: !g.submissions }">
            <th scope="row" class="hosts-name">{{ g.group }}</th>
            <td class="num tabular" data-label="Forms 30d">{{ n(g.forms30d) }}</td>
            <td class="num tabular" data-label="Subs 30d">{{ n(g.submissions30d) }}</td>
            <td class="num tabular" data-label="Forms all">{{ n(g.forms) }}</td>
            <td class="num tabular" data-label="Subs all">{{ n(g.submissions) }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" class="hosts-name">Total</th>
            <td class="num tabular" data-label="Forms 30d">{{ n(hosts.total.forms30d) }}</td>
            <td class="num tabular" data-label="Subs 30d">{{ n(hosts.total.submissions30d) }}</td>
            <td class="num tabular" data-label="Forms all">{{ n(hosts.total.forms) }}</td>
            <td class="num tabular" data-label="Subs all">{{ n(hosts.total.submissions) }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    </template>
    <p v-if="hosts" class="hosts-note">From each submission’s referrer. Spam and unsolved challenges are left out. A form posted to from more than one host counts under each, so the form total is distinct forms, not the sum.</p>

    <template v-if="hosts">
      <h3 class="label hosts-sub">Lists</h3>
      <div class="table-wrap">
        <table class="table office-stack">
          <caption class="sr-only">Sign-ups and lists by where the list's sign-up form is hosted, last 30 and 90 days</caption>
          <thead>
            <tr>
              <th scope="col">Host</th>
              <th scope="col" class="num">Lists · 30d</th>
              <th scope="col" class="num">Sign-ups · 30d</th>
              <th scope="col" class="num">Lists · 90d</th>
              <th scope="col" class="num">Sign-ups · 90d</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in hosts.lists.groups" :key="g.group" :class="{ muted: !g.signUps90d }">
              <th scope="row" class="hosts-name">{{ g.group }}</th>
              <td class="num tabular" data-label="Lists 30d">{{ n(g.lists30d) }}</td>
              <td class="num tabular" data-label="Sign-ups 30d">{{ n(g.signUps30d) }}</td>
              <td class="num tabular" data-label="Lists 90d">{{ n(g.lists90d) }}</td>
              <td class="num tabular" data-label="Sign-ups 90d">{{ n(g.signUps90d) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" class="hosts-name">Total</th>
              <td class="num tabular" data-label="Lists 30d">{{ n(hosts.lists.total.lists30d) }}</td>
              <td class="num tabular" data-label="Sign-ups 30d">{{ n(hosts.lists.total.signUps30d) }}</td>
              <td class="num tabular" data-label="Lists 90d">{{ n(hosts.lists.total.lists90d) }}</td>
              <td class="num tabular" data-label="Sign-ups 90d">{{ n(hosts.lists.total.signUps90d) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="hosts-note">From the page each sign-up came from, over 90 days rather than all time. “Unknown” is a sign-up that named no page, usually a script.</p>
    </template>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
.hosts-name {
  font-weight: 500;
  text-align: left;
}
tfoot th,
tfoot td {
  font-weight: 600;
  border-top: 1px solid var(--line);
}
.hosts-sub {
  display: block;
  margin: var(--s-4) 0 var(--s-2);
  color: var(--fg-muted);
}
.hosts-sub:first-of-type {
  margin-top: 0;
}
.hosts-note {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
</style>
