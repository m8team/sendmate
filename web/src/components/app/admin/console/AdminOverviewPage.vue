<script setup lang="ts">
/**
 * /app/admin: the long-run picture, Pulse first, then Lists on the same period. What's happening this minute and the emergency
 * switch are on the Live page; the frame still shows a banner on every page when the switch is off.
 */
import AdminFrame from './AdminFrame.vue';
import AdminPulse from '../AdminPulse.vue';
import AdminListsPulse from '../AdminListsPulse.vue';
import AdminGrowth from '../AdminGrowth.vue';
import AdminUsage from '../AdminUsage.vue';
import AdminHosts from '../AdminHosts.vue';
import AdminRefused from '../AdminRefused.vue';
</script>

<template>
  <AdminFrame page="overview" title="Admin" sub="How sendm8 is growing and what it’s using. For what’s happening right now, and the emergency switch, see Live.">
    <div class="console-stack">
      <AdminPulse />
      <AdminListsPulse />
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
</style>
