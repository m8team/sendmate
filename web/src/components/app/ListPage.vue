<script setup lang="ts">
/** /app/lists/<id>: loads the list from the URL, then shows its page. */
import FormLoader from './FormLoader.vue';
import ListApp from './lists/ListApp.vue';
import { t } from '../../i18n';
</script>

<template>
  <FormLoader v-slot="{ form }" :title-template="t.lists.page.pageTitle" :crumb-index="1" variant="list" kind="list">
    <ListApp :form="form" />
  </FormLoader>
</template>
