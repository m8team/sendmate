/** Turns API errors into short, friendly inline copy. The API's own `message` is the fallback. */
import { isApiError } from './client';
import { t } from '../../i18n';

const COPY: Record<string, string> = t.errors.byCode;

/** Codes whose API message carries the useful detail (e.g. what Discord or Resend said). */
const PASS_THROUGH = new Set(['channel_invalid', 'test_failed', 'resend_key_invalid']);

export interface FieldError {
  /** The request field that failed, e.g. `webhookUrl` or `settings.honeypotField`. */
  field: string | null;
  message: string;
}

const sentence = (s: string) => {
  const t = s.trim();
  if (!t) return t;
  const cap = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?)]$/.test(cap) ? cap : `${cap}.`;
};

/** Splits a `validation_failed` message like `webhookUrl: must be a Discord webhook URL`. */
export function splitValidation(message: string): FieldError {
  const m = message.match(/^([\w.[\]]+): (.+)$/s);
  if (!m) return { field: null, message: sentence(message) };
  return { field: m[1], message: sentence(m[2]) };
}

export function errorCode(err: unknown): string | null {
  return isApiError(err) ? err.code : null;
}

export function friendlyError(err: unknown): string {
  if (!isApiError(err)) return t.errors.generic;
  if (PASS_THROUGH.has(err.code)) return sentence(err.message);
  if (err.code === 'validation_failed') return splitValidation(err.message).message;
  return COPY[err.code] ?? (err.message ? sentence(err.message) : t.errors.generic);
}

/** Like friendlyError, but also says which field was at fault when the API tells us. */
export function fieldError(err: unknown): FieldError {
  if (isApiError(err) && err.code === 'validation_failed') return splitValidation(err.message);
  return { field: null, message: friendlyError(err) };
}
