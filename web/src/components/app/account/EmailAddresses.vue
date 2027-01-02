<script setup lang="ts">
import { nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue';
import type { EmailAddressDto } from '@sendm8/shared';
import Icon from '../../ui/Icon.vue';
import { t } from '../../../i18n';
import { api } from '../../../lib/api/endpoints';
import { countdown, resendCooldownLeft } from '../../../lib/api/adapters';
import { errorCode, friendlyError } from '../../../lib/api/errors';
import { toast } from '../../../lib/toast';
import { dayMonth } from '../InboxUtils';
import { checkNewAddress, isAccountAddress } from './resendRules';
import { useEmailAccount } from './useEmailAccount';

/** Recipients: every address a form can email, each verified once by its inbox. */
const { loading, me, addresses } = useEmailAccount();

const resend = reactive<Record<string, 'idle' | 'sending' | 'sent'>>({});
const recipErrors = reactive<Record<string, string>>({});
const removingAddr = ref<string | null>(null);
const newAddress = ref('');
const newAddressError = ref('');
const adding = ref(false);

const isLogin = (a: EmailAddressDto) => isAccountAddress(a, me.value?.user.email);
const sinceLabel = (ts: number | null) => (ts ? dayMonth(ts) : null);
/** "Resend in 0:42", split around the time so the countdown can be set in monospace. */
const [resendInBefore, resendInAfter = ''] = t.account.addresses.resendIn({ time: '\u0000' }).split('\u0000');
const refetch = () => api.listEmails().catch(() => addresses.value);

function patchAddress(next: EmailAddressDto) {
  addresses.value = addresses.value.map((a) => (a.id === next.id ? next : a));
}

/* A ticking clock for resend countdowns, only while one is running. */
const tick = ref(Date.now());
let tickTimer = 0;
const cooldownLeft = (a: EmailAddressDto) => resendCooldownLeft(a, tick.value);
watch(
  () => addresses.value.some((a) => resendCooldownLeft(a, tick.value) > 0),
  (running) => {
    window.clearInterval(tickTimer);
    if (running) tickTimer = window.setInterval(() => (tick.value = Date.now()), 1000);
  },
);
onBeforeUnmount(() => window.clearInterval(tickTimer));

async function resendVerification(a: EmailAddressDto) {
  if (resend[a.id] === 'sending' || cooldownLeft(a) > 0) return;
  resend[a.id] = 'sending';
  recipErrors[a.id] = '';
  try {
    const updated = await api.resendEmail(a.id);
    tick.value = Date.now();
    patchAddress({ ...updated, verificationSentAt: Math.max(updated.verificationSentAt ?? 0, Date.now() - 1000) });
    resend[a.id] = 'sent';
    toast(t.account.addresses.linkSent({ email: a.email }));
  } catch (err) {
    resend[a.id] = 'idle';
    if (errorCode(err) === 'resend_cooldown') {
      toast(friendlyError(err));
      // Our clock and the server's disagree: fetch the real send time for the countdown.
      addresses.value = await refetch();
    } else if (errorCode(err) === 'already_verified') {
      addresses.value = await refetch();
    } else {
      recipErrors[a.id] = friendlyError(err);
    }
  }
}

async function addAddress() {
  if (adding.value) return;
  const v = newAddress.value.trim();
  newAddressError.value = checkNewAddress(v);
  if (newAddressError.value) return nextTick(() => document.getElementById('rk-new-address')?.focus());
  adding.value = true;
  try {
    const a = await api.addEmail(v, true);
    tick.value = Date.now();
    // An address already here comes back when a link went out to move its forms in.
    const again = addresses.value.some((x) => x.id === a.id);
    if (again) patchAddress(a);
    else addresses.value = [...addresses.value, a.verified ? a : { ...a, verificationSentAt: a.verificationSentAt ?? Date.now() }];
    newAddress.value = '';
    if (!a.verified) resend[a.id] = 'sent';
    toast(a.verified && !again ? t.account.addresses.added({ email: a.email }) : t.account.addresses.checkInbox({ email: a.email }));
  } catch (err) {
    newAddressError.value = friendlyError(err);
    // The address is kept even if the email failed to send, so show it.
    if (['email_budget_exhausted', 'email_send_failed', 'email_bounced'].includes(errorCode(err) ?? '')) addresses.value = await refetch();
    nextTick(() => document.getElementById('rk-new-address')?.focus());
  } finally {
    adding.value = false;
  }
}

async function removeAddress(a: EmailAddressDto) {
  if (removingAddr.value) return;
  removingAddr.value = a.id;
  try {
    await api.deleteEmail(a.id);
    addresses.value = addresses.value.filter((x) => x.id !== a.id);
    toast(t.account.addresses.removed({ email: a.email }));
  } catch (err) {
    recipErrors[a.id] = friendlyError(err);
  } finally {
    removingAddr.value = null;
  }
}
</script>

<template>
  <section class="panel recips" aria-labelledby="rk-recips-title">
    <header class="panel-head">
      <h2 id="rk-recips-title" class="h3">{{ t.account.addresses.title }}</h2>
      <p>{{ t.account.addresses.help }}</p>
      <p v-html="t.account.addresses.claimNote"></p>
    </header>
    <ul class="recip-list" role="list" :aria-busy="loading ? 'true' : undefined">
      <li v-if="loading" class="recip" aria-hidden="true">
        <span class="skel" style="width: 1.2rem; height: 1.2rem"></span>
        <span class="skel" style="width: 60%; height: 0.8rem"></span>
      </li>
      <li v-for="r in addresses" :key="r.id" class="recip">
        <span class="recip-icon" aria-hidden="true"><Icon name="mail" :size="18" /></span>
        <span class="recip-email">{{ r.email }}</span>
        <span class="recip-status">
          <span v-if="r.bounced" class="tag tag-signal" :title="t.account.addresses.bouncedHint">{{ t.account.addresses.bounced }}</span>
          <span v-else-if="r.verified" class="tag tag-ok">{{ t.account.addresses.verified({ date: sinceLabel(r.verifiedAt), login: isLogin(r) }) }}</span>
          <span v-else class="tag tag-warn">{{ t.account.addresses.notVerified }}</span>
        </span>
        <span class="recip-action">
          <template v-if="!r.verified">
            <span v-if="cooldownLeft(r) > 0" class="small ok-text recip-cooldown">
              <Icon name="check" :size="14" /> {{ t.account.addresses.sentStop }} <span class="muted">{{ resendInBefore }}<span class="mono tabular">{{ countdown(cooldownLeft(r)) }}</span>{{ resendInAfter }}</span>
            </span>
            <span v-else-if="!r.bounced && resend[r.id] === 'sent' && !r.verificationSentAt" class="small ok-text"><Icon name="check" :size="14" /> {{ t.account.addresses.sent }}</span>
            <button
              v-else
              type="button"
              class="btn btn-outline btn-xs"
              :aria-disabled="resend[r.id] === 'sending' ? 'true' : undefined"
              :aria-label="resend[r.id] === 'sending' ? undefined : t.account.addresses.resendLinkTo({ email: r.email })"
              @click="resendVerification(r)"
            >
              <Icon name="refresh" :size="14" /> {{ resend[r.id] === 'sending' ? t.account.addresses.sending : t.account.addresses.resendLink }}
            </button>
          </template>
          <button v-if="!isLogin(r)" type="button" class="btn btn-ghost btn-xs rk-remove" :aria-disabled="removingAddr === r.id ? 'true' : undefined" @click="removeAddress(r)">
            <Icon name="trash" :size="14" /><span class="sr-only">{{ t.account.addresses.removeAddress({ email: r.email }) }}</span>
          </button>
        </span>
        <p v-if="recipErrors[r.id]" class="field-error recip-error" role="alert">{{ recipErrors[r.id] }}</p>
      </li>
      <li class="recip recip-add">
        <span class="recip-icon" aria-hidden="true"><Icon name="plus" :size="18" /></span>
        <form class="recip-form" novalidate @submit.prevent="addAddress">
          <label class="sr-only" for="rk-new-address">{{ t.account.addresses.addLabel }}</label>
          <input
            id="rk-new-address"
            v-model="newAddress"
            class="input"
            type="email"
            autocomplete="email"
            placeholder="hello@yourdomain.com"
            :aria-invalid="newAddressError ? 'true' : undefined"
            :aria-describedby="newAddressError ? 'rk-new-address-err' : undefined"
          />
          <button type="submit" class="btn btn-outline" :aria-disabled="adding ? 'true' : undefined">{{ adding ? t.account.addresses.sending : t.account.addresses.add }}</button>
          <p v-if="newAddressError" id="rk-new-address-err" class="field-error"><Icon name="alert" :size="14" /> {{ newAddressError }}</p>
        </form>
      </li>
    </ul>
  </section>
</template>

<style scoped src="./account-panel.css"></style>
<style scoped>
.recip-list {
  display: grid;
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
.recip {
  display: grid;
  grid-template-columns: 1.25rem minmax(0, 1fr) auto auto;
  align-items: center;
  gap: var(--s-3);
  min-height: 3.25rem;
  padding: var(--s-2) var(--s-4);
  border-bottom: 1px solid var(--line);
}
.recip:last-child {
  border-bottom: 0;
}
.recip-icon {
  display: grid;
  place-items: center;
  color: var(--fg-muted);
}
.recip-email {
  overflow-wrap: anywhere;
}
.recip-action {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--s-2);
  flex-wrap: wrap;
}
/* A line of its own: beside the address, a long message squeezes it to a letter's width. */
.recip-error {
  grid-column: 2 / -1;
}
.ok-text {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--ok);
}
.rk-remove {
  --btn-fg: var(--fg-muted);
}
.rk-remove:hover {
  --btn-fg: var(--signal-text);
}
@media (max-width: 700px) {
  .recip {
    grid-template-columns: 1.25rem minmax(0, 1fr);
    row-gap: var(--s-1);
    padding-block: var(--s-3);
  }
  .recip-status,
  .recip-action {
    grid-column: 2;
    justify-content: flex-start;
  }
}
/* After the 700px rule on purpose: the add row keeps its wider icon column. */
.recip-add {
  grid-template-columns: 1.25rem minmax(0, 1fr);
}
.recip-form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  align-items: center;
}
.recip-form .input {
  flex: 1 1 14rem;
  min-width: 0;
}
.recip-form .field-error {
  flex-basis: 100%;
}
</style>
