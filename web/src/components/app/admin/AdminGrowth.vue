<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { AdminGrowthDto, NeedMoreWant } from "@sendm8/shared";
import Icon from "../../ui/Icon.vue";
import { api } from "../../../lib/api/endpoints";
import { friendlyError } from "../../../lib/api/errors";
import { sourceShares } from "../../../lib/heardFrom";

/**
 * Acquisition: how people found sendm8, which sites send real traffic, and where agents build from.
 * "Live" means a submission from a public website, from someone other than the form's owner.
 */
const growth = ref<AdminGrowthDto | null>(null);
const loadError = ref("");

async function load() {
  loadError.value = "";
  try {
    growth.value = await api.adminGrowth();
  } catch (err) {
    loadError.value = friendlyError(err);
  }
}

const n = (value: number) => value.toLocaleString("en-GB");
const people = (count: number) => `${n(count)} ${count === 1 ? "account" : "accounts"}`;
const EXTRAS: Record<NeedMoreWant, string> = {
  auto_reply: "Automatic replies to visitors",
  no_branding: "sendm8 branding removed",
  higher_limits: "Higher limits",
};
const shares = computed(() =>
  growth.value ? sourceShares(growth.value.sources) : [],
);
const aiSplit = computed(() => shares.value.find((s) => s.split)?.split ?? null);
const skipped = computed(
  () => growth.value?.sources.find((s) => s.source === "skipped")?.count ?? 0,
);

onMounted(load);
</script>

<template>
  <section class="office-section" aria-labelledby="office-growth">
    <div class="office-bar">
      <h2 id="office-growth" class="office-title">
        Acquisition
      </h2>
      <button type="button" class="btn btn-ghost btn-xs" @click="load">
        <Icon name="refresh" :size="14" /> Refresh
      </button>
    </div>

    <p v-if="loadError" class="field-error" role="alert">
      <Icon name="alert" :size="14" /> {{ loadError }}
    </p>
    <div
      v-else-if="!growth"
      class="skel"
      style="height: 7rem"
      aria-hidden="true"
    ></div>
    <template v-else>
      <div class="gr-two gr-first">
        <div>
          <h3 class="label gr-sub">How people found sendm8</h3>
          <p v-if="!shares.length" class="office-empty">
            No answers yet. New accounts are asked once, on their forms page.
          </p>
          <ul v-else role="list" class="gr-bars">
            <li v-for="s in shares" :key="s.source">
              <span class="gr-bar-label">{{ s.label }}</span>
              <span
                class="meter gr-meter"
                :style="{ '--pct': `${Math.max(s.pct, 2)}%` }"
                role="img"
                :aria-label="`${s.pct}%`"
              ></span>
              <span class="tabular gr-count">{{ s.count }}</span>
            </li>
          </ul>
          <p v-if="aiSplit" class="gr-note">
            AI tool: {{ aiSplit.tool }} as one answer, {{ aiSplit.assistant }} as “AI assistant” and {{ aiSplit.builder }} as “AI site or app builder” (the two choices offered before).
          </p>
          <p v-if="skipped" class="gr-note">
            {{ skipped }} skipped the question.
          </p>
        </div>

        <div>
          <h3 class="label gr-sub">Sites sending real submissions to forms · 30 days</h3>
          <div class="table-wrap">
            <table class="table office-stack">
              <caption class="sr-only">
                Sites sending real submissions in the last 30 days
              </caption>
              <thead>
                <tr>
                  <th scope="col">Site</th>
                  <th scope="col" class="num">Forms</th>
                  <th scope="col" class="num">Submissions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in growth.topSites" :key="s.host">
                  <td class="office-value">{{ s.host }}</td>
                  <td class="num tabular" data-label="Forms">{{ s.forms }}</td>
                  <td class="num tabular" data-label="Submissions">{{ s.submissions }}</td>
                </tr>
                <tr v-if="!growth.topSites.length">
                  <td colspan="3" class="muted">
                    No live forms yet. Testing from localhost doesn’t count.
                  </td>

                </tr>
              </tbody>
            </table>
          </div>
          <p class="gr-note">Sites sending sign-ups to lists are in the Lists section above.</p>
        </div>
      </div>

      <h3 class="label gr-sub gr-section">Where agents build from</h3>
      <div class="gr-three">
        <div>
          <h4 class="label gr-sub">AI tools people named</h4>
          <p v-if="!growth.aiNamed.length" class="office-empty">
            Nobody has named one yet.
          </p>
          <ul v-else role="list" class="gr-list">
            <li v-for="a in growth.aiNamed" :key="a.name">
              <span>{{ a.name }}</span>
              <span class="tabular gr-count">{{ a.count }}</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 class="label gr-sub">Form snippet source · 90 days</h4>
          <div class="table-wrap">
            <table class="table office-stack">
              <caption class="sr-only">
                Forms by the _via label in the snippet they came from
              </caption>
              <thead>
                <tr>
                  <th scope="col"><code>_via</code></th>
                  <th scope="col" class="num">Forms</th>
                  <th scope="col" class="num">Submissions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in growth.via" :key="v.via">
                  <td class="mono office-value">{{ v.via }}</td>
                  <td class="num tabular" data-label="Forms">{{ v.forms }}</td>
                  <td class="num tabular" data-label="Submissions">{{ v.submissions }}</td>
                </tr>
                <tr v-if="!growth.via.length">
                  <td colspan="3" class="muted">
                    No forms built from a labelled snippet yet.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 class="label gr-sub">MCP server · 30 days</h4>
          <p class="gr-note">
            {{ n(growth.mcp.calls) }} calls from clients,
            {{ n(growth.mcp.botCalls) }} from bots and registries.
          </p>
          <ul v-if="growth.mcp.clients.length" role="list" class="gr-list">
            <li v-for="m in growth.mcp.clients" :key="`${m.client}|${m.event}`">
              <span class="mono office-value">{{ m.client }} · {{ m.event }}</span>
              <span class="tabular gr-count">{{ n(m.calls) }}</span>
            </li>
          </ul>
        </div>
      </div>

      <h3 class="label gr-sub gr-section">Would people pay for extras?</h3>
      <p class="gr-note">
        “Need more?” in the dashboard, last 100 days. {{ people(growth.needMore.opened) }} opened it, {{ n(growth.needMore.answered) }} answered. Would pay about $12 a month:
        {{ n(growth.needMore.pay.yes) }} yes, {{ n(growth.needMore.pay.maybe) }} maybe, {{ n(growth.needMore.pay.no) }} no.
      </p>
      <div class="table-wrap">
        <table class="table office-stack">
          <caption class="sr-only">
            Extras people want, and whether the same people would pay
          </caption>
          <thead>
            <tr>
              <th scope="col">Extra</th>
              <th scope="col" class="num">Want it</th>
              <th scope="col" class="num">Would pay</th>
              <th scope="col" class="num">Maybe</th>
              <th scope="col" class="num">No</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="w in growth.needMore.wants" :key="w.want">
              <td class="office-value">{{ EXTRAS[w.want] }}</td>
              <td class="num tabular" data-label="Want it">{{ n(w.accounts) }}</td>
              <td class="num tabular" data-label="Would pay">{{ n(w.yes) }}</td>
              <td class="num tabular" data-label="Maybe">{{ n(w.maybe) }}</td>
              <td class="num tabular" data-label="No">{{ n(w.no) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped src="./admin-section.css"></style>
<style scoped>
.gr-label,
.gr-sub {
  color: var(--fg-muted);
}
.gr-note {
  margin-top: var(--s-2);
  font-size: var(--fs-xs);
  color: var(--fg-muted);
}
.gr-two.gr-first {
  margin-top: 0;
}
.gr-two {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--s-6);
  margin-top: var(--s-5);
}
.gr-sub {
  display: block;
  margin-bottom: var(--s-3);
  text-align: start;
}
.gr-section {
  margin-top: var(--s-6);
  color: var(--fg);
  font-weight: 600;
}
.gr-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--s-6);
}
.gr-list {
  display: grid;
  gap: var(--s-2);
  font-size: var(--fs-sm);
}
.gr-list li {
  display: flex;
  justify-content: space-between;
  gap: var(--s-3);
  min-width: 0;
}
.gr-list .office-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gr-bars {
  display: grid;
  gap: var(--s-2);
}
.gr-bars li {
  display: grid;
  grid-template-columns: minmax(8rem, 13rem) minmax(0, 1fr) 2.5rem;
  align-items: center;
  gap: var(--s-3);
  font-size: var(--fs-sm);
}
.gr-count {
  text-align: end;
}
@media (max-width: 900px) {
  .gr-two,
  .gr-three {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
