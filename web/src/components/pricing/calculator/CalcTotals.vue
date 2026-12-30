<script setup lang="ts">
import { computed } from 'vue';
import { digestLabel, n, type CalcLimits, type Estimate, type Mode } from './calcLogic';

const props = defineProps<{ result: Estimate; mode: Mode; limits: CalcLimits }>();

const cap = computed(() => props.limits.emailsPerDay);
const monthCap = computed(() => props.limits.submissionsPerFormPerMonth);
const digestAt = computed(() => digestLabel(props.limits.digestHourUtc));
</script>

<template>
  <div>
    <p class="field-label">Estimate, typical day</p>
    <dl class="lines" data-play>
      <div class="line">
        <dt>Submissions a day, all forms</dt>
        <dd>{{ n(result.total) }}</dd>
      </div>
      <div class="line">
        <dt>Dashboard inbox</dt>
        <dd>{{ n(result.total) }}</dd>
      </div>
      <div class="line">
        <dt>Discord · Slack · webhooks</dt>
        <dd>{{ n(result.total) }}</dd>
      </div>
      <div class="line line-meter">
        <dt>{{ mode === 'byok' ? 'Emails via your Resend key' : 'Emails sent instantly' }}</dt>
        <dd>
          <template v-if="mode === 'ours'">{{ n(result.instant) }} / {{ n(cap) }}</template>
          <template v-else>{{ n(result.instant) }}</template>
        </dd>
        <div
          v-if="mode === 'ours'"
          class="meter"
          :class="{ 'is-high': result.total > cap }"
          :style="{ '--pct': `${result.emailPct}%` }"
          aria-hidden="true"
        ></div>
      </div>
      <div class="line" :class="{ 'is-flag': result.overflow > 0 }">
        <dt>Held for the {{ digestAt }} digest</dt>
        <dd>{{ n(result.overflow) }}</dd>
      </div>
      <div class="line line-meter" :class="{ 'is-flag': result.overMonth }">
        <dt>Per form, a month</dt>
        <dd>{{ n(result.perMonth) }} / {{ n(monthCap) }}</dd>
        <div class="meter" :class="{ 'is-high': result.overMonth }" :style="{ '--pct': `${result.monthPct}%` }" aria-hidden="true"></div>
      </div>
    </dl>
    <p class="due">
      <span>Postage due</span>
      <span class="due-sum">0.00</span>
    </p>
  </div>
</template>

<style scoped>
.lines {
  margin-top: var(--s-2);
}
.line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.4rem var(--s-3);
  padding-block: 0.6rem;
  border-top: 1px solid var(--line);
}
.line dt {
  color: var(--fg-muted);
}
.line dd {
  font-weight: 600;
  text-align: end;
}
.line .meter {
  grid-column: 1 / -1;
  margin-bottom: 0.2rem;
}
.line.is-flag dt,
.line.is-flag dd {
  color: var(--signal-text);
}
.due {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--s-3);
  padding-top: var(--s-4);
  border-top: 2px solid var(--fg);
  font-weight: 600;
}
.due-sum {
  font-size: var(--fs-title);
  font-weight: 700;
  line-height: 1;
  letter-spacing: var(--track-title);
}
/* The meters fill to their level. */
@media (prefers-reduced-motion: no-preference) {
  [data-playing] .meter::before {
    transform-origin: 0 0;
    animation: meter-fill var(--dur-4) var(--ease-out) 0.1s backwards;
  }
  @keyframes meter-fill {
    from {
      transform: scaleX(0);
    }
  }
}
</style>
