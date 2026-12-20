<script setup lang="ts">
/** /app/admin/reports: abuse reports, each linking to its form or list. */
import AdminFrame from './AdminFrame.vue';
import AdminReports from '../AdminReports.vue';
</script>

<template>
  <AdminFrame page="reports" title="Reports" sub="Abuse reports from visitors about forms and lists. Resolve them, or disable or restore what they’re about.">
    <AdminReports />
  </AdminFrame>
</template>
