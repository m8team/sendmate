<script setup lang="ts">
/** /app/admin/errors: grouped errors from the Worker and browsers. */
import AdminFrame from './AdminFrame.vue';
import AdminErrors from '../AdminErrors.vue';
</script>

<template>
  <AdminFrame page="errors" title="Errors" sub="Grouped errors from the Worker and from browsers, newest first.">
    <AdminErrors />
  </AdminFrame>
</template>
