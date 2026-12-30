<script setup lang="ts">
/**
 * The table on the Lists page (/app/lists): each list's name, status and endpoint, how many people are on it,
 * and a copy button (or placeholders while loading). A row opens the list.
 */
import Icon from '../../ui/Icon.vue';
import { emailAddressOf, formStatusTag } from '../inbox/formStatus';
import { formatCount } from '../settings/settingsHelpers';
import { formPath } from '../../../lib/api/session';
import type { Form } from '../../../lib/api/types';
import { t } from '../../../i18n';

defineProps<{ lists: Form[]; loading?: boolean }>();
</script>

<template>
  <div class="lt" role="table" :aria-label="t.lists.rack.label">
    <div class="lt-row lt-head" role="row">
      <span role="columnheader">{{ t.lists.rack.colList }}</span>
      <span role="columnheader" class="num">{{ t.lists.rack.colPeople }}</span>
      <span role="columnheader"><span class="sr-only">{{ t.rack.table.colEndpoint }}</span></span>
    </div>
    <template v-if="loading">
      <div v-for="n in 2" :key="n" class="lt-row lt-item lt-skel" role="row" aria-hidden="true">
        <span class="lt-id">
          <span class="skel" :style="{ display: 'block', width: `${30 + n * 10}%`, height: '0.9rem' }"></span>
          <span class="skel" style="display: block; width: 9rem; height: 0.7rem; margin-top: 0.35rem"></span>
        </span>
        <span class="skel num-skel"></span>
        <span></span>
      </div>
    </template>
    <div v-for="l in lists" v-else :key="l.id" class="lt-row lt-item" role="row">
      <div class="lt-id" role="cell">
        <p class="lt-name">
          <a :href="formPath(l)" class="lt-link">{{ l.name }}</a>
          <span v-if="l.status !== 'active'" class="tag" :class="formStatusTag(l.status).cls">{{ formStatusTag(l.status).text }}</span>
        </p>
        <p class="lt-endpoint mono"><bdi>/l/{{ emailAddressOf(l.emailEndpoint) ?? l.id }}</bdi></p>
      </div>
      <p class="num lt-people" role="cell">{{ formatCount(l.subscriberCount) }}</p>
      <span class="lt-copy" role="cell">
        <button type="button" class="icon-btn copy-btn" :data-copy="l.endpoint" :data-copy-toast="t.rack.row.endpointCopied" :aria-label="t.rack.row.copyEndpointFor({ name: l.name })" :title="t.rack.row.copyEndpoint">
          <span class="copy-idle"><Icon name="copy" :size="15" /></span>
          <span class="copy-done" aria-hidden="true"><Icon name="check" :size="15" /></span>
        </button>
      </span>
    </div>
  </div>
</template>

<style scoped>
.lt {
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  overflow: hidden;
}
.lt-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem 2.5rem;
  column-gap: var(--s-4);
  align-items: center;
  padding: 0 var(--s-4);
}
.lt-head {
  min-height: 2.75rem;
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.lt-item {
  position: relative;
  min-height: 4.25rem;
  padding-block: var(--s-3);
  border-bottom: 1px solid var(--line);
}
.lt-item:last-child {
  border-bottom: 0;
}
.lt-item:not(.lt-skel):hover {
  background: var(--bg-sunk);
}
.lt-id {
  min-width: 0;
}
.lt-name {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-width: 0;
}
.lt-link {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--fg);
  text-decoration: none;
}
/* Stretched link: the whole row opens the list. */
.lt-link::after {
  content: '';
  position: absolute;
  inset: 0;
}
.lt-link:focus-visible {
  outline: none;
  box-shadow: none;
}
.lt-link:focus-visible::after {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
.lt-endpoint {
  margin-top: 0.125rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-2xs);
  color: var(--fg-muted);
}
.num {
  text-align: end;
}
.lt-people {
  font-size: 1.125rem;
  font-weight: 700;
}
.num-skel {
  justify-self: end;
  width: 2.5rem;
  height: 0.8rem;
}
.lt-copy {
  position: relative;
  z-index: 1;
  justify-self: end;
}
.lt-copy .icon-btn {
  color: var(--fg-muted);
}
.lt-copy .icon-btn:hover {
  color: var(--fg);
}
/* Phones: a narrower count column leaves the name more room. */
@media (max-width: 40rem) {
  .lt-row {
    grid-template-columns: minmax(0, 1fr) auto 2.5rem;
    column-gap: var(--s-3);
    padding-inline: var(--s-3);
  }
}
</style>
