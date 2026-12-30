<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import { t } from '../../../i18n';
import { useEmailAccount } from './useEmailAccount';

/** "Send notifications from": a local part @ a verified Resend domain, or a typed address. */
defineProps<{ savedFrom: string | null }>();

const { senderName, fromPlaceholder, sender } = useEmailAccount();
/** "Inboxes will say …", split around the address so it can be set in bold. */
const [inboxesBefore, inboxesAfter = ''] = t.account.sender.inboxesSay({ from: '\u0000' }).split('\u0000');
const { domains, domainsLoading, domainsRestricted, domainsError, fromName, localPart, fromDomain, fromFree, fromSaveError, savingFrom, nextFrom, saveFrom } = sender;
</script>

<template>
  <form class="fromform" novalidate @submit.prevent="saveFrom">
    <fieldset class="from">
      <legend class="field-label">{{ t.account.sender.legend }}</legend>
      <p v-if="domainsLoading" class="skel" style="height: 2.75rem" aria-hidden="true"></p>
      <template v-else-if="domains.length && !domainsRestricted">
        <label class="sr-only" for="rk-from-name">{{ t.account.sender.nameLabel }}</label>
        <input id="rk-from-name" v-model="fromName" class="input from-name" autocomplete="off" :placeholder="senderName" />
        <div class="from-row">
          <label class="sr-only" for="rk-local">{{ t.account.sender.localLabel }}</label>
          <input
            id="rk-local"
            v-model="localPart"
            class="input mono from-local"
            autocomplete="off"
            spellcheck="false"
            :aria-invalid="fromSaveError ? 'true' : undefined"
            :aria-describedby="fromSaveError ? 'rk-local-err rk-from-hint2' : 'rk-from-hint2'"
          />
          <span class="from-at mono" aria-hidden="true">@</span>
          <label class="sr-only" for="rk-domain">{{ t.account.sender.domainLabel }}</label>
          <select id="rk-domain" v-model="fromDomain" class="select mono from-domain" aria-describedby="rk-from-hint2">
            <option v-for="d in domains" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>
      </template>
      <template v-else>
        <label class="sr-only" for="rk-from-free">{{ t.account.sender.freeLabel }}</label>
        <input
          id="rk-from-free"
          v-model="fromFree"
          class="input mono"
          autocomplete="off"
          spellcheck="false"
          :placeholder="fromPlaceholder"
          :aria-invalid="fromSaveError ? 'true' : undefined"
          :aria-describedby="fromSaveError ? 'rk-local-err rk-from-hint2' : 'rk-from-hint2'"
        />
      </template>
      <p v-if="fromSaveError" id="rk-local-err" class="field-error"><Icon name="alert" :size="14" /> {{ fromSaveError }}</p>
      <p id="rk-from-hint2" class="field-hint">
        <template v-if="domainsRestricted">{{ t.account.sender.restricted }}</template>
        <template v-else-if="domainsError">{{ t.account.sender.domainsError({ error: domainsError }) }}</template>
        <template v-else-if="domains.length">{{ t.account.sender.onlyVerified }}</template>
        <template v-else>{{ t.account.sender.noDomains }}</template>
        {{ inboxesBefore }}<b>{{ nextFrom || fromPlaceholder }}</b>{{ inboxesAfter }}
      </p>
    </fieldset>
    <div class="from-actions">
      <span v-if="nextFrom === savedFrom" class="tag tag-ok">{{ t.common.saved }}</span>
      <button type="submit" class="btn btn-outline btn-sm" :disabled="nextFrom === savedFrom" :aria-disabled="savingFrom ? 'true' : undefined">
        {{ savingFrom ? t.account.sender.checking : t.account.sender.save }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.fromform {
  display: grid;
  gap: var(--s-3);
}
.from {
  display: grid;
  gap: var(--s-2);
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
.from legend {
  padding: 0;
  margin-bottom: var(--s-2);
}
.from-row {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-width: 0;
}
.from-local {
  flex: 0 1 11rem;
  min-width: 0;
}
.from-at {
  font-size: 1.1rem;
  color: var(--fg-muted);
}
.from-domain {
  flex: 1;
  min-width: 0;
}
.from-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--s-3);
}
@media (max-width: 560px) {
  .from-row {
    flex-wrap: wrap;
  }
  .from-local {
    flex: 1 1 8rem;
  }
  .from-domain {
    flex-basis: 100%;
  }
}
</style>
