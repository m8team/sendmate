/**
 * How the Worker delivers to webhooks, Discord, Slack and Telegram. The Worker uses these and the site
 * quotes them, so the docs can't drift from what's sent.
 */

/** User-Agent on every outgoing delivery request. */
export const DELIVERY_USER_AGENT = "sendm8/1.0 (+https://sendm8.com)";

/** How long a destination has to answer before the attempt counts as a timeout. */
export const DELIVERY_TIMEOUT_MS = 5_000;

/** Minutes to wait before the next attempt, after attempt 1, 2, 3 and so on. The last entry covers any later attempt. */
export const RETRY_BACKOFF_MINUTES = [1, 5, 30, 120, 720] as const;

/** Minutes to wait after a failed attempt (counted from 1) before trying again. */
export function retryDelayMinutes(attempt: number): number {
  return RETRY_BACKOFF_MINUTES[Math.min(Math.max(attempt, 1), RETRY_BACKOFF_MINUTES.length) - 1]!;
}

/**
 * The wait before each automatic retry when a delivery gets `maxAttempts` attempts in all, e.g. [1, 5, 30, 120]
 * for 5. The first attempt is immediate, so there is one wait fewer than attempts.
 */
export function retryDelaysMinutes(maxAttempts: number): number[] {
  return Array.from({ length: Math.max(0, maxAttempts - 1) }, (_, i) => retryDelayMinutes(i + 1));
}
