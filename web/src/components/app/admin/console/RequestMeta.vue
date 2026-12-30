<script setup lang="ts">
/**
 * What a request told us, in full: country, IP hash (short, tap to filter, copy button), site and
 * referrer, user agent and spam reasons, of a stored message or of the test post that opened an endpoint
 * (tagged "test post"). Values link to the live page filtered by them. With `list`, it's
 * a list's first sign-up, which keeps only its page and IP hash: no country or browser rows, and a line saying so.
 */
import type { AdminRequestMeta } from '@sendm8/shared';
import Icon from '../../../ui/Icon.vue';
import { toast } from '../../../../lib/toast';
import { isBlocked } from './blocks';
import { browserHint, countryLabel, ipShort, liveLink } from './consoleRules';

defineProps<{ meta: AdminRequestMeta; view?: 'forms' | 'submissions'; list?: boolean }>();

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast('Copied.');
  } catch {
    toast(value, 6000);
  }
}
</script>

<template>
  <dl class="rm">
    <div v-if="list" class="rm-row">
      <dt>From</dt>
      <dd class="muted">The first sign-up. Sign-ups keep only the page and an IP hash: no country or browser.</dd>
    </div>
    <div v-if="!list" class="rm-row">
      <dt>Where</dt>
      <dd>
        <a v-if="meta.country" :href="liveLink({ country: meta.country, window: '24h' }, view)">{{ countryLabel(meta.country) }}</a>
        <span v-else class="muted">Unknown country</span>
      </dd>
    </div>
    <div class="rm-row">
      <dt>IP hash</dt>
      <dd>
        <template v-if="meta.ipHash">
          <a class="mono" :href="liveLink({ ip: meta.ipHash, window: '24h' }, view)" :title="meta.ipHash">{{ ipShort(meta.ipHash) }}</a>
          <button type="button" class="icon-btn rm-copy" :aria-label="`Copy IP hash ${meta.ipHash}`" @click="copy(meta.ipHash)"><Icon name="copy" :size="14" /></button>
          <span v-if="isBlocked('ip_hash', meta.ipHash)" class="tag tag-signal">Blocked</span>
        </template>
        <span v-else class="muted">None</span>
      </dd>
    </div>
    <div class="rm-row">
      <dt>Site</dt>
      <dd>
        <template v-if="meta.site">
          <a :href="liveLink({ site: meta.site, window: '24h' }, view)">{{ meta.site }}</a>
          <span v-if="isBlocked('site', meta.site)" class="tag tag-signal">Blocked</span>
        </template>
        <span v-else class="muted">No referrer</span>
        <span v-if="meta.referrer" class="rm-full mono">{{ meta.referrer }}</span>
      </dd>
    </div>
    <div v-if="!list" class="rm-row">
      <dt>Browser</dt>
      <dd>
        {{ browserHint(meta.userAgent) }}
        <span v-if="meta.userAgent" class="rm-full mono">{{ meta.userAgent }}</span>
      </dd>
    </div>
    <div v-if="meta.spamReasons.length || meta.via || meta.test" class="rm-row">
      <dt>Notes</dt>
      <dd class="rm-tags">
        <span v-if="meta.test" class="tag tag-plain">test post</span>
        <span v-for="r in meta.spamReasons" :key="r" class="tag tag-warn">{{ r.replaceAll('_', ' ') }}</span>
        <span v-if="meta.via" class="tag tag-plain">via {{ meta.via }}</span>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.rm {
  display: grid;
  gap: 0.3rem;
  font-size: var(--fs-xs);
}
.rm-row {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  gap: var(--s-2);
  align-items: baseline;
}
.rm dt {
  color: var(--fg-muted);
}
.rm dd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.5rem;
  min-width: 0;
}
.rm-full {
  flex-basis: 100%;
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
  overflow-wrap: anywhere;
}
.rm-copy {
  width: 1.75rem;
  height: 1.75rem;
  margin-block: -0.5rem;
}
/* Wide screens: two columns of details, so a feed row stays short. */
@media (min-width: 900px) {
  .rm {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.3rem var(--s-5);
  }
}
.rm-tags {
  gap: var(--s-1);
}
</style>
