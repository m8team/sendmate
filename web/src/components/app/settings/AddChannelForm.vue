<script setup lang="ts">
import Icon from '../../ui/Icon.vue';
import ChannelMark from '../ChannelMark.vue';
import { channelMeta } from '../SettingsChannelRules';
import ChannelEmailFields from './ChannelEmailFields.vue';
import ChannelTelegramFields from './ChannelTelegramFields.vue';
import ChannelUrlField from './ChannelUrlField.vue';
import { useFormSettings } from './useFormSettings';
import { t } from '../../../i18n';

const { addChannel: add } = useFormSettings();
const { addType, addTypes, addErr, addBusy, addLabel, addLabelDefault, cancelAdd, addChannel } = add;
</script>

<template>
  <form class="addpanel" novalidate aria-labelledby="fs-add-title" @submit.prevent="addChannel">
    <h3 id="fs-add-title" class="h4">{{ t.settings.add.title }}</h3>
    <fieldset class="addtype">
      <legend class="field-label">{{ t.settings.add.type }}</legend>
      <label v-for="ty in addTypes" :key="ty" class="addtype-opt" :class="{ on: addType === ty }">
        <input v-model="addType" type="radio" name="fs-addtype" :value="ty" class="sr-only" />
        <ChannelMark :type="ty" />
        <span>{{ channelMeta[ty].name }}</span>
      </label>
    </fieldset>

    <div class="field">
      <label class="field-label" for="fs-add-label">{{ t.settings.add.label }} <span class="muted">{{ t.settings.add.optional }}</span></label>
      <input
        id="fs-add-label"
        v-model="addLabel"
        class="input"
        maxlength="80"
        autocomplete="off"
        :placeholder="addLabelDefault"
        :aria-invalid="addErr.label ? 'true' : undefined"
        :aria-describedby="addErr.label ? 'fs-add-label-err' : 'fs-add-label-hint'"
      />
      <p v-if="addErr.label" id="fs-add-label-err" class="field-error"><Icon name="alert" :size="14" /> {{ addErr.label }}</p>
      <p v-else id="fs-add-label-hint" class="field-hint">{{ t.settings.add.labelHint }}</p>
    </div>

    <ChannelEmailFields v-if="addType === 'email'" />
    <ChannelTelegramFields v-else-if="addType === 'telegram'" />
    <ChannelUrlField v-else :type="addType" />

    <div class="addpanel-actions">
      <button type="button" class="btn btn-ghost" @click="cancelAdd">{{ t.common.cancel }}</button>
      <button type="submit" class="btn btn-signal" :aria-disabled="addBusy ? 'true' : undefined">
        <Icon :name="addBusy ? 'clock' : 'plus'" /> {{ addBusy ? t.settings.add.checking : t.settings.add.submit({ name: channelMeta[addType].name }) }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.addpanel {
  display: grid;
  gap: var(--s-4);
  padding: var(--s-4);
  border: 1px solid var(--line);
  border-radius: var(--r-3);
  background: var(--bg);
}
.addtype {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s-2);
  margin: 0;
  padding: 0;
  border: 0;
}
.addtype legend {
  width: 100%;
  margin-bottom: var(--s-2);
  padding: 0;
}
.addtype-opt {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  min-height: 2.5rem;
  padding: 0.35rem 0.75rem 0.35rem 0.45rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-2);
  font-weight: 500;
  font-size: var(--fs-sm);
  cursor: pointer;
}
.addtype-opt:hover {
  background: var(--bg-sunk);
}
.addtype-opt.on {
  border-color: var(--fg);
  background: var(--pale);
  box-shadow: inset 0 0 0 1px var(--fg);
}
.addtype-opt:has(input:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
.addpanel-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--s-2);
  flex-wrap: wrap;
}
@media (max-width: 560px) {
  .addpanel {
    padding: var(--s-3);
  }
}
</style>
