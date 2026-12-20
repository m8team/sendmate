import { DELIVERY_USER_AGENT, type WebhookPayload } from '@sendm8/shared';

/**
 * One example webhook delivery, quoted by the webhook docs and the webhook guide. The payload is typed
 * against what the Worker sends (webhookPayload in worker/src/channels/webhook.ts), so it can't drift.
 */
export const samplePayload: WebhookPayload = {
  event: 'submission.created',
  form: { id: 'k3x9q2m7ab', name: 'Studio contact' },
  submission: {
    id: '01k53n7xq2r8m4de7q2k9f4x3m',
    createdAt: '2026-09-14T15:42:07.000Z',
    data: {
      name: 'Alex Moreno',
      email: 'alex@moreno.dev',
      message: 'Hiya! Are you free for a quick project in October?',
    },
    subject: null,
    replyTo: 'alex@moreno.dev',
    referrer: 'https://studio.example/contact',
    country: 'ES',
    files: [],
  },
};

export const samplePayloadJson = JSON.stringify(samplePayload, null, 2);

/** The request line and headers for samplePayload (the signature is illustrative). */
export const sampleHeaders = `POST /hooks/sendm8 HTTP/1.1
Content-Type: application/json
User-Agent: ${DELIVERY_USER_AGENT}
X-Sendm8-Event: ${samplePayload.event}
X-Sendm8-Delivery: ${samplePayload.submission.id}
X-Sendm8-Signature: t=1789400527,v1=5967b4fd69839aeb4fabdbcee4b69e8e2f3f690d2602b67034f1b30382e1b79e`;
