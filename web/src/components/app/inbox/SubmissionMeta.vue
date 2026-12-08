<script setup lang="ts">
/** Where a submission came from: country, browser, referrer, a note on IPs, its reference and its id. */
import type { Submission } from '../../../lib/api/types';
import { t } from '../../../i18n';

defineProps<{ s: Submission }>();
</script>

<template>
  <dl class="meta">
    <div>
      <dt>{{ t.inbox.meta.country }}</dt>
      <dd>{{ s.meta.countryName ?? t.inbox.meta.unknown }}</dd>
    </div>
    <div>
      <dt>{{ t.inbox.meta.browser }}</dt>
      <dd :title="s.meta.userAgent ?? undefined">{{ s.meta.browser ?? t.inbox.meta.unknown }}</dd>
    </div>
    <div>
      <dt>{{ t.inbox.meta.referrer }}</dt>
      <dd>{{ s.meta.referrer ?? t.inbox.meta.direct }}</dd>
    </div>
    <div>
      <dt>{{ t.inbox.meta.ip }}</dt>
      <dd>{{ t.inbox.meta.ipNotStored }}</dd>
    </div>
    <div>
      <dt>{{ t.inbox.meta.reference }}</dt>
      <dd class="mono">{{ s.tracking }}</dd>
    </div>
    <div>
      <dt>{{ t.inbox.meta.id }}</dt>
      <dd class="mono">{{ s.id }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.meta {
  display: grid;
  gap: var(--s-2);
}
.meta > div {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: var(--s-4);
  align-items: baseline;
}
.meta dt {
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.meta dd {
  overflow-wrap: anywhere;
}
.meta dd.mono {
  font-size: var(--fs-xs);
}
</style>
