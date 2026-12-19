import { describe, expect, it, vi } from 'vitest';
import { singleFlight } from './singleFlight';

describe('singleFlight', () => {
  it('runs a fetch once however often it is tapped while it is on its way', async () => {
    let resolve!: () => void;
    const work = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    const tap = singleFlight(work);
    const first = tap();
    const second = tap();
    expect(work).toHaveBeenCalledTimes(1);
    resolve();
    await Promise.all([first, second]);
    void tap();
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('lets it run again after a failure', async () => {
    const work = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('ok');
    const tap = singleFlight(work);
    await expect(tap()).rejects.toThrow('offline');
    await expect(tap()).resolves.toBe('ok');
  });
});
