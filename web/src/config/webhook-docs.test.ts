import { readFileSync } from 'node:fs';
import { DELIVERY_TIMEOUT_MS, DELIVERY_USER_AGENT, LIMITS as DEFAULTS, retryDelaysMinutes } from '@sendm8/shared';
import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';
import { limits } from './site';
import { sampleHeaders, samplePayload } from './webhookSample';

// The webhook docs once showed a flat payload, a made-up User-Agent and a retry that never happens.
// These keep every place that describes a delivery in step with the Worker.
const webhooksMd = readFileSync(new URL('../../../docs/webhooks.md', import.meta.url), 'utf8');

describe('retry schedule', () => {
  it('waits once fewer than there are attempts, and repeats the last wait past the list', () => {
    expect(retryDelaysMinutes(5)).toEqual([1, 5, 30, 120]);
    expect(retryDelaysMinutes(7)).toEqual([1, 5, 30, 120, 720, 720]);
    expect(retryDelaysMinutes(1)).toEqual([]);
  });

  it('is what the site quotes', () => {
    expect(limits.retrySchedule).toHaveLength(LIMITS.maxDeliveryAttempts - 1);
    expect(limits.retrySchedule).toEqual(['1m', '5m', '30m', '2h']);
  });

  it('is what docs/webhooks.md says', () => {
    const minutes = retryDelaysMinutes(DEFAULTS.maxDeliveryAttempts);
    const list = `${minutes.slice(0, -1).join(', ')} and ${minutes.at(-1)}`;
    expect(webhooksMd).toContain(`retried after ${list} minutes (${DEFAULTS.maxDeliveryAttempts} attempts in total)`);
  });
});

describe('the webhook request', () => {
  it('quotes the real User-Agent and timeout', () => {
    expect(sampleHeaders).toContain(`User-Agent: ${DELIVERY_USER_AGENT}`);
    expect(webhooksMd).toContain(`User-Agent: ${DELIVERY_USER_AGENT}`);
    expect(limits.webhookTimeoutSeconds).toBe(DELIVERY_TIMEOUT_MS / 1000);
    expect(webhooksMd).toContain(`within ${DELIVERY_TIMEOUT_MS / 1000} seconds`);
  });

  it('shows the same payload fields in docs/webhooks.md as the site sample', () => {
    const json = JSON.parse(webhooksMd.match(/```json\n([\s\S]+?)\n```/)![1]!);
    expect(Object.keys(json).sort()).toEqual(Object.keys(samplePayload).sort());
    expect(Object.keys(json.submission).sort()).toEqual(Object.keys(samplePayload.submission).sort());
  });
});
