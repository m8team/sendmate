/**
 * Numbers a page's requests so only the newest one's answer is used. Answers can arrive out of order:
 * a slow request for an old filter must not overwrite the list for the new one.
 *
 * `start()` begins a request and makes every earlier one stale. A follow-up that shouldn't cancel the
 * current request, like "load more", takes `current()` instead, and goes stale when the next `start()` runs.
 */
export function requestSequence() {
  let latest = 0;
  return {
    start: () => ++latest,
    current: () => latest,
    isCurrent: (ticket: number) => ticket === latest,
  };
}
