<script setup lang="ts">
/**
 * The emergency switch: stops new no-account forms and lists (email endpoints) being created, instance-wide,
 * until it's turned off. Existing ones, and forms and lists in accounts, keep working. Visitors posting to a brand-new
 * endpoint get "New email endpoints are paused for now…" (503, code new_endpoints_paused).
 */
import { ref } from 'vue';
import Icon from '../../../ui/Icon.vue';
import { api } from '../../../../lib/api/endpoints';
import { useAdminAction } from '../useAdminAction';
import { since } from './consoleRules';
import { loadNow, now, nowError, switchState } from './nowStore';

const reason = ref('');
const confirming = ref(false);
const { busy, run } = useAdminAction();

async function set(on: boolean) {
  const done = on ? 'New no-account forms and lists are switched off.' : 'New no-account forms and lists are back on.';
  if (await run('switch', () => api.pauseNewEndpoints(on, reason.value), done)) {
    confirming.value = false;
    reason.value = '';
    await loadNow(true);
  }
}
</script>

<template>
  <section id="switch" class="es" :class="{ 'is-on': switchState === 'off', 'is-unknown': switchState === 'unknown' }" aria-labelledby="es-title">
    <div class="es-main">
      <h2 id="es-title" class="es-title"><Icon name="pause" :size="16" /> New no-account forms and lists</h2>
      <p v-if="switchState === 'off' && now?.pause" class="es-state">
        <span class="tag tag-signal">Switched off</span> {{ since(now.pause.since, now.at) }}<template v-if="now.pause.reason">: “{{ now.pause.reason }}”</template>
      </p>
      <p v-else-if="switchState === 'on'" class="es-state"><span class="tag tag-ok">On</span> anyone can open an email endpoint with a first submission or sign-up.</p>
      <p v-else-if="switchState === 'unknown'" class="es-state" role="alert">
        <span class="tag tag-signal"><Icon name="alert" :size="12" /> Unknown</span> Couldn’t read whether it’s on or off<template v-if="nowError">: {{ nowError }}</template>
      </p>
      <p v-else class="es-state" aria-live="polite"><span class="tag">Checking…</span></p>
      <p class="es-help">
        Switching off refuses submissions and sign-ups that would create a new email endpoint. Existing endpoints, and forms and lists in accounts, keep working.
        Visitors see: “New email endpoints are paused for now, so this message wasn’t sent.”
      </p>
    </div>
    <div class="es-actions">
      <button v-if="switchState === 'unknown'" type="button" class="btn btn-outline btn-sm" @click="loadNow(true)"><Icon name="refresh" :size="16" /> Try again</button>
      <template v-else-if="switchState === 'loading'"></template>
      <template v-else-if="switchState === 'off'">
        <button type="button" class="btn btn-outline btn-sm" :aria-disabled="busy.switch ? 'true' : undefined" @click="set(false)"><Icon name="play" :size="16" /> Switch back on</button>
      </template>
      <form v-else-if="confirming" class="es-confirm" novalidate @submit.prevent="set(true)">
        <label class="field-label" for="es-reason">Why? <span class="muted">(optional, shown in the banner)</span></label>
        <input id="es-reason" v-model="reason" class="input" maxlength="200" placeholder="plus-alias flood from Tor" />
        <div class="cluster">
          <button type="button" class="btn btn-ghost btn-sm" @click="confirming = false">Cancel</button>
          <button type="submit" class="btn btn-danger btn-sm" :aria-disabled="busy.switch ? 'true' : undefined">Switch off now</button>
        </div>
      </form>
      <button v-else type="button" class="btn btn-danger btn-sm" @click="confirming = true"><Icon name="pause" :size="16" /> Switch off…</button>
    </div>
  </section>
</template>

<style scoped>
.es {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--s-3) var(--s-5);
  align-items: start;
  padding: var(--s-4);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
}
.es.is-on {
  border-color: var(--signal);
  background: var(--signal-wash);
}
.es.is-unknown {
  border-color: var(--signal);
}
.es-main {
  display: grid;
  gap: var(--s-2);
}
.es-title {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  font-size: var(--fs-h4);
  font-weight: 700;
  letter-spacing: var(--track-title);
}
.es-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s-2);
}
.es-help {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.es-confirm {
  display: grid;
  gap: var(--s-2);
  width: min(22rem, 100%);
}
@media (max-width: 720px) {
  .es {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
