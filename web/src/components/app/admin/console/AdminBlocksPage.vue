<script setup lang="ts">
/** /app/admin/blocks: everything blocked, adding and lifting blocks, and suspending a user by id. */
import AdminFrame from './AdminFrame.vue';
import AdminBlocklist from '../AdminBlocklist.vue';
import AdminSuspendUser from '../AdminSuspendUser.vue';
import { ref } from 'vue';

const list = ref<InstanceType<typeof AdminBlocklist> | null>(null);
</script>

<template>
  <AdminFrame page="blocks" title="Blocks" sub="Blocked IPs, addresses, domains and websites, and suspended accounts.">
    <template #default="{ me }">
      <AdminBlocklist ref="list" />
      <div class="bp-gap"><AdminSuspendUser :my-id="me?.user.id" @changed="list?.load()" /></div>
    </template>
  </AdminFrame>
</template>

<style scoped>
.bp-gap {
  margin-top: var(--s-6);
  padding-top: var(--s-5);
  border-top: 1px solid var(--line);
  max-width: 40rem;
}
</style>
