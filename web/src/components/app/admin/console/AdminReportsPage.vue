<script setup lang="ts">
/** /app/admin/reports: abuse reports, each linking to its form. */
import AdminFrame from './AdminFrame.vue';
import AdminReports from '../AdminReports.vue';
</script>

<template>
  <AdminFrame page="reports" title="Reports" sub="Abuse reports from visitors. Resolve them, or disable or restore the form.">
    <AdminReports />
  </AdminFrame>
</template>
