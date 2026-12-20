<script setup lang="ts">
/** The lists section of /app, under the forms: each list's name and endpoint, how many people are on it, and a copy button. A row opens the list. */
import Icon from '../../ui/Icon.vue';
import { emailAddressOf, formStatusTag } from '../inbox/formStatus';
import { formatCount } from '../settings/settingsHelpers';
import { formPath } from '../../../lib/api/session';
import type { Form } from '../../../lib/api/types';
import { t } from '../../../i18n';

defineProps<{ lists: Form[] }>();
</script>

<template>
  <section class="app-section lt-section">
    <h2 class="app-section-title lt-title">{{ t.lists.rack.title }}</h2>
    <p class="lt-sub">{{ t.lists.rack.sub }}</p>
    <div class="lt" role="table" :aria-label="t.lists.rack.label">
      <div class="lt-row lt-head" role="row">
        <span role="columnheader">{{ t.lists.rack.colList }}</span>
        <span role="columnheader" class="num">{{ t.lists.rack.colPeople }}</span>
        <span role="columnheader"><span class="sr-only">{{ t.rack.table.colEndpoint }}</span></span>
      </div>
      <div v-for="l in lists" :key="l.id" class="lt-row lt-item" role="row">
        <div class="lt-id" role="cell">
          <p class="lt-name">
            <a :href="formPath(l)" class="lt-link">{{ l.name }}</a>
            <span v-if="l.status !== 'active'" class="tag" :class="formStatusTag(l.status).cls">{{ formStatusTag(l.status).text }}</span>
          </p>
          <p class="lt-endpoint mono">/l/{{ emailAddressOf(l.emailEndpoint) ?? l.id }}</p>
        </div>
        <p class="num tabular" role="cell">{{ formatCount(l.subscriberCount) }}</p>
        <span class="lt-copy" role="cell">
          <button type="button" class="icon-btn copy-btn" :data-copy="l.endpoint" :data-copy-toast="t.rack.row.endpointCopied" :aria-label="t.rack.row.copyEndpointFor({ name: l.name })" :title="t.rack.row.copyEndpoint">
            <span class="copy-idle"><Icon name="copy" :size="15" /></span>
            <span class="copy-done" aria-hidden="true"><Icon name="check" :size="15" /></span>
          </button>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lt-section {
  margin-top: var(--s-6);
}
.lt-title {
  margin-bottom: var(--s-1);
}
.lt-sub {
  margin-bottom: var(--s-3);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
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
  min-height: 2.25rem;
  background: var(--bg-sunk);
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-2xs);
  font-weight: 500;
  color: var(--fg-muted);
}
.lt-item {
  position: relative;
  min-height: 3.5rem;
  padding-block: var(--s-3);
  border-bottom: 1px solid var(--line);
}
.lt-item:last-child {
  border-bottom: 0;
}
.lt-item:hover {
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
</style>
