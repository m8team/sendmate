/**
 * Logic behind the homepage's previews: the form line that follows the visitor's email, and
 * what each channel receives for a submission. Formats mirror the Worker's real output
 * (worker/src/email/templates.ts, worker/src/channels/*, docs/webhooks.md), so keep them
 * in step if those change.
 */

import type { WebhookPayload } from '@sendm8/shared';

export const PLACEHOLDER_EMAIL = 'you@example.com';
export const FORM_NAME = 'Contact';
export const FORM_ID = 'k3x9q2m7ab';

export interface Fields {
  name: string;
  email: string;
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL_RE.test(value.trim());

/** The address shown in the endpoint: what they typed, or the placeholder while it's empty. */
export function addressFor(input: string): string {
  const v = input.trim();
  return v === '' ? PLACEHOLDER_EMAIL : v;
}

export const endpointFor = (base: string, input: string) => `${base}${addressFor(input)}`;

export const snippetFor = (base: string, input: string) => `<form action="${endpointFor(base, input)}" method="POST">`;

/** The title of a chat message, and the email subject, for a form its owner named. */
export const titleFor = (formName = FORM_NAME) => `New submission: ${formName}`;

/** Reply-To is whoever wrote in, when the email field is a real address. */
export const replyToFor = (f: Fields) => (isEmail(f.email) ? f.email.trim() : null);

export function webhookBody(f: Fields, opts: { id: string; createdAt: string; referrer: string }): string {
  const payload: WebhookPayload = {
    event: 'submission.created',
    form: { id: FORM_ID, name: FORM_NAME },
    submission: {
      id: opts.id,
      createdAt: opts.createdAt,
      data: { name: f.name, email: f.email, message: f.message },
      subject: null,
      replyTo: replyToFor(f),
      referrer: opts.referrer,
      country: 'GB',
      files: [],
    },
  };
  return JSON.stringify(payload, null, 2);
}
