import { describe, expect, it } from 'vitest';
import { requestSequence } from './requestSequence';

const deferred = <T>() => {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};

describe('requestSequence', () => {
  it('keeps only the answer to the newest request, whatever order answers arrive in', async () => {
    const seq = requestSequence();
    const shown: string[] = [];
    const fetchFor = async (answer: Promise<string>) => {
      const ticket = seq.start();
      const value = await answer;
      if (seq.isCurrent(ticket)) shown.push(value);
    };
    const old = deferred<string>();
    const fresh = deferred<string>();
    const a = fetchFor(old.promise);
    const b = fetchFor(fresh.promise);
    fresh.resolve('new filter');
    old.resolve('old filter');
    await Promise.all([a, b]);
    expect(shown).toEqual(['new filter']);
  });

  it('drops a "load more" page that was asked for before the filter changed', async () => {
    const seq = requestSequence();
    seq.start();
    const ticket = seq.current();
    seq.start();
    expect(seq.isCurrent(ticket)).toBe(false);
    expect(seq.isCurrent(seq.current())).toBe(true);
  });
});
