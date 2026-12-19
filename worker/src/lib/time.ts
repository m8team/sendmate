/** UTC day key, e.g. `2026-09-14`. */
export function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * UTC clock-hour key, e.g. `2026-09-14T08`, for hourly counters in usage_daily. It sorts after its own
 * day's key, so the daily cleanup (which deletes days before a cutoff) removes these rows too.
 */
export function hourKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 13);
}

/** UTC day key for the first day of the month containing `ms`. */
export function monthStartKey(ms: number): string {
  return `${new Date(ms).toISOString().slice(0, 7)}-01`;
}
