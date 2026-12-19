/**
 * Wraps an async action so a second tap while the first is on its way joins it instead of starting
 * another request. Once it settles, the next call runs it again.
 */
export function singleFlight<T>(work: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () => (pending ??= work().finally(() => (pending = null)));
}
