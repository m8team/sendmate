import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../../../config/limits';
import { site } from '../../../config/site';
import {
  FEEDBACK_MESSAGE_MAX,
  feedbackEndpoint,
  feedbackFailure,
  feedbackPage,
  feedbackPayload,
  sendFeedback,
  type FeedbackDraft,
  type FeedbackPayload,
} from './feedback';

const context = { page: '/app/forms/[id]/settings', language: 'fr', browser: 'Mozilla/5.0 (Test)' };
const draft = (over: Partial<FeedbackDraft> = {}): FeedbackDraft => ({
  kind: 'bug',
  message: '  The export button does nothing.\nI expected a CSV.  ',
  replyTo: 'kim@example.com',
  context,
  ...over,
});

describe('feedbackEndpoint', () => {
  it('is on for sendm8.com, with the form configured in site.ts', () => {
    expect(site.feedbackEndpoint).toBe('https://sendm8.com/f/eacs349h4v');
    expect(feedbackEndpoint(site.feedbackEndpoint, 'https://sendm8.com')).toBe('https://sendm8.com/f/eacs349h4v');
  });

  it('is off when nothing is configured', () => {
    expect(feedbackEndpoint('', 'https://sendm8.com')).toBeNull();
    expect(feedbackEndpoint('   ', 'https://sendm8.com')).toBeNull();
  });

  it('is off on any other site, so a self-hosted copy never sends its users’ feedback to sendm8.com', () => {
    expect(feedbackEndpoint('https://sendm8.com/f/eacs349h4v', 'https://forms.example.com')).toBeNull();
    expect(feedbackEndpoint('https://sendm8.com/f/eacs349h4v', 'https://sendm8.example.workers.dev')).toBeNull();
    expect(feedbackEndpoint('https://sendm8.com/f/eacs349h4v', 'http://localhost:8787')).toBeNull();
    // Not even a lookalike host or another port.
    expect(feedbackEndpoint('https://sendm8.com/f/eacs349h4v', 'https://sendm8.com.evil.test')).toBeNull();
    expect(feedbackEndpoint('http://localhost:8787/f/abc', 'http://localhost:8794')).toBeNull();
  });

  it('is on for a self-hoster’s own form on their own instance', () => {
    expect(feedbackEndpoint('https://forms.example.com/f/k3x9q2m7ab', 'https://forms.example.com')).toBe('https://forms.example.com/f/k3x9q2m7ab');
  });

  it('is off for anything that isn’t an http(s) URL', () => {
    expect(feedbackEndpoint('not a url', 'https://sendm8.com')).toBeNull();
    expect(feedbackEndpoint('javascript:alert(1)', 'null')).toBeNull();
    expect(feedbackEndpoint('/f/eacs349h4v', 'https://sendm8.com')).toBeNull();
  });
});

describe('feedbackPage', () => {
  it('keeps the path and drops the query and fragment', () => {
    expect(feedbackPage('/app/account/email')).toBe('/app/account/email');
    expect(feedbackPage('/app/admin/user?id=u_123')).toBe('/app/admin/user');
    expect(feedbackPage('/app#token=abc')).toBe('/app');
  });

  it('hides the form or list id, which belongs to the account', () => {
    expect(feedbackPage('/app/forms/k3x9q2m7ab')).toBe('/app/forms/[id]');
    expect(feedbackPage('/app/forms/k3x9q2m7ab/settings')).toBe('/app/forms/[id]/settings');
    expect(feedbackPage('/app/lists/l8b2x7q1zz/settings/')).toBe('/app/lists/[id]/settings/');
    expect(feedbackPage('/app/lists')).toBe('/app/lists');
    expect(feedbackPage('/app/lists/')).toBe('/app/lists/');
  });
});

describe('feedbackPayload', () => {
  it('posts a bug report with its subject, the message, the reply address and the shown context', () => {
    expect(feedbackPayload(draft())).toEqual({
      kind: 'bug',
      message: 'The export button does nothing.\nI expected a CSV.',
      _subject: 'Bug report',
      _replyto: 'kim@example.com',
      page: '/app/forms/[id]/settings',
      language: 'fr',
      browser: 'Mozilla/5.0 (Test)',
    });
  });

  it('posts a feature request with its own subject', () => {
    const payload = feedbackPayload(draft({ kind: 'feature', message: 'Webhooks for lists, please.' }));
    expect(payload.kind).toBe('feature');
    expect(payload._subject).toBe('Feature request');
    expect(payload.message).toBe('Webhooks for lists, please.');
  });

  it('posts "Need more?" with the extras they picked and whether they’d pay', () => {
    const payload = feedbackPayload(draft({ kind: 'more', message: ' 5,000 submissions a month ', answer: { wants: ['auto_reply', 'higher_limits'], pay: 'maybe' } }));
    expect(payload).toMatchObject({ kind: 'more', message: '5,000 submissions a month', wants: 'auto_reply, higher_limits', would_pay: 'maybe', _subject: 'Need more' });
  });

  it('leaves out the choices they didn’t make, or weren’t asked', () => {
    for (const d of [draft({ kind: 'more', answer: { wants: [], pay: null } }), draft({ kind: 'more' }), draft({ kind: 'bug', answer: { wants: ['auto_reply'], pay: 'yes' } })]) {
      expect(feedbackPayload(d)).not.toHaveProperty('would_pay');
      expect(feedbackPayload(d)).not.toHaveProperty('wants');
    }
  });

  it('leaves the reply address out entirely when they send without it', () => {
    for (const kind of ['bug', 'feature', 'more'] as const) {
      const payload = feedbackPayload(draft({ kind, replyTo: null }));
      expect('_replyto' in payload).toBe(false);
      expect(JSON.stringify(payload)).not.toContain('kim@example.com');
    }
  });

  it('holds nothing beyond the fields the dialog lists', () => {
    // FeedbackDialog.vue labels exactly these (its LABELS is typed by FeedbackPayload's keys).
    const shown: (keyof FeedbackPayload)[] = ['kind', 'message', 'wants', 'would_pay', '_subject', '_replyto', 'page', 'language', 'browser'];
    const extra = { ...draft(), formId: 'k3x9q2m7ab', token: 'secret', submissions: [{ a: 1 }] } as FeedbackDraft;
    for (const d of [extra, draft({ replyTo: null }), draft({ kind: 'feature' }), draft({ kind: 'more', answer: { wants: ['no_branding'], pay: 'yes' } })]) {
      const payload = feedbackPayload(d);
      expect(Object.keys(payload).every((k) => shown.includes(k as keyof FeedbackPayload))).toBe(true);
      expect(Object.values(payload).every((v) => typeof v === 'string')).toBe(true);
      expect(JSON.stringify(payload)).not.toMatch(/k3x9q2m7ab|secret|submissions/);
    }
  });
});

describe('FEEDBACK_MESSAGE_MAX', () => {
  it('always fits the endpoint’s per-field limit, even in a script that takes 3 bytes a character', () => {
    expect(FEEDBACK_MESSAGE_MAX).toBeGreaterThanOrEqual(1000);
    expect(new TextEncoder().encode('界'.repeat(FEEDBACK_MESSAGE_MAX)).byteLength).toBeLessThanOrEqual(LIMITS.maxFieldValueBytes);
    // An emoji is two of the units maxlength counts, and 4 bytes.
    expect(new TextEncoder().encode('😀'.repeat(FEEDBACK_MESSAGE_MAX / 2)).byteLength).toBeLessThanOrEqual(LIMITS.maxFieldValueBytes);
  });
});

describe('feedbackFailure', () => {
  it('maps the endpoint’s answers to what the dialog says', () => {
    expect(feedbackFailure(null)).toBe('offline');
    expect(feedbackFailure(429, 'rate_limited')).toBe('rate_limited');
    expect(feedbackFailure(429, 'quota_exceeded')).toBe('rate_limited');
    expect(feedbackFailure(404, 'form_not_found')).toBe('refused');
    expect(feedbackFailure(410, 'form_disabled')).toBe('refused');
    expect(feedbackFailure(422, 'invalid_fields')).toBe('refused');
    expect(feedbackFailure(500, 'internal_error')).toBe('refused');
  });
});

describe('sendFeedback', () => {
  const payload = feedbackPayload(draft());
  const answer = (status: number, body: unknown) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

  it('posts the payload as JSON, asking for JSON, without cookies or a referrer', async () => {
    const fetcher = vi.fn(async () => answer(200, { ok: true, id: 's_1' }));
    await expect(sendFeedback('https://sendm8.test/f/abc', payload, fetcher as unknown as typeof fetch)).resolves.toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://sendm8.test/f/abc');
    expect(init).toMatchObject({
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    expect(JSON.parse(init.body as string)).toEqual(payload);
  });

  it('says why it failed', async () => {
    const send = (res: () => Promise<Response>) => sendFeedback('https://sendm8.test/f/abc', payload, res as unknown as typeof fetch);
    await expect(send(async () => answer(429, { ok: false, error: { code: 'rate_limited', message: 'Whoa' } }))).resolves.toEqual({ ok: false, failure: 'rate_limited' });
    await expect(send(async () => answer(404, { ok: false, error: { code: 'form_not_found', message: 'No' } }))).resolves.toEqual({ ok: false, failure: 'refused' });
    await expect(send(async () => answer(502, '<html>Bad gateway</html>'))).resolves.toEqual({ ok: false, failure: 'refused' });
    await expect(send(async () => answer(200, '<html>not json</html>'))).resolves.toEqual({ ok: false, failure: 'refused' });
    await expect(
      send(async () => {
        throw new TypeError('Failed to fetch');
      }),
    ).resolves.toEqual({ ok: false, failure: 'offline' });
  });
});
