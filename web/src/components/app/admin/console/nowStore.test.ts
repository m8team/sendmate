import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminNowDto } from '@sendm8/shared';

const adminNow = vi.fn<() => Promise<AdminNowDto>>();
vi.mock('../../../../lib/api/endpoints', () => ({ api: { adminNow: () => adminNow() } }));

const reading = (pause: AdminNowDto['pause']) => ({ at: Date.now(), pause }) as AdminNowDto;

describe('the /admin/now reading', () => {
  beforeEach(() => {
    vi.resetModules();
    adminNow.mockReset();
  });

  it("says it couldn't read the switch, rather than guessing, when the first load fails", async () => {
    const store = await import('./nowStore');
    adminNow.mockRejectedValueOnce(new Error('Network down'));
    await store.loadNow();
    expect(store.switchState.value).toBe('unknown');
    expect(store.nowError.value).toBe('Network down');
  });

  it('forgets a switch state it can no longer vouch for after a reload fails', async () => {
    const store = await import('./nowStore');
    adminNow.mockResolvedValueOnce(reading(null));
    await store.loadNow();
    expect(store.switchState.value).toBe('on');
    adminNow.mockRejectedValueOnce(new Error('Server error'));
    await store.loadNow(true);
    expect(store.switchState.value).toBe('unknown');
    adminNow.mockResolvedValueOnce(reading({ since: Date.now(), reason: null, by: 'boss' } as unknown as NonNullable<AdminNowDto['pause']>));
    await store.loadNow(true);
    expect(store.switchState.value).toBe('off');
    expect(store.nowError.value).toBe('');
  });

  it('says it is checking while a forced reload is on its way', async () => {
    const store = await import('./nowStore');
    adminNow.mockResolvedValueOnce(reading(null));
    await store.loadNow();
    let resolve!: (v: AdminNowDto) => void;
    adminNow.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const loading = store.loadNow(true);
    expect(store.switchState.value).toBe('loading');
    resolve(reading(null));
    await loading;
    expect(store.switchState.value).toBe('on');
  });
});
