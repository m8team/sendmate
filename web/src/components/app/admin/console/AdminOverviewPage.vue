<script setup lang="ts">
/** /app/admin: what's happening right now, the emergency switch, then the long-run picture. */
import AdminFrame from './AdminFrame.vue';
import NowStrip from './NowStrip.vue';
import EmergencySwitch from './EmergencySwitch.vue';
import AdminPulse from '../AdminPulse.vue';
import AdminGrowth from '../AdminGrowth.vue';
import AdminUsage from '../AdminUsage.vue';
import AdminHosts from '../AdminHosts.vue';
import AdminRefused from '../AdminRefused.vue';
</script>

<template>
  <AdminFrame page="overview" title="Admin" sub="What’s happening now, and how sendm8 is growing. Actions here affect every account.">
    <div class="console-stack">
      <NowStrip />
      <EmergencySwitch />
      <AdminPulse />
      <AdminUsage />
      <AdminRefused />
      <AdminGrowth />
      <AdminHosts />
    </div>
  </AdminFrame>
</template>

<style scoped>
.console-stack > :deep(.office-section + .office-section) {
  margin-top: var(--s-6);
  padding-top: var(--s-5);
  border-top: 1px solid var(--line);
}
.console-stack > :deep(.es) {
  margin-top: var(--s-5);
}
.console-stack > :deep(.es + .office-section) {
  margin-top: var(--s-6);
}
</style>
