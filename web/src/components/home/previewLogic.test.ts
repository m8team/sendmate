// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  addressFor,
  endpointFor,
  isEmail,
  markPlaceholders,
  PLACEHOLDER_EMAIL,
  replyToFor,
  rowsFor,
  snippetFor,
  titleFor,
  webhookBody,
} from './previewLogic';

const base = 'https://sendm8.com/f/';
const sam = { name: 'Sam Taylor', email: 'sam@example.com', message: 'Hi!' };

describe('endpoint line', () => {
  it('uses the placeholder until they type', () => {
    expect(addressFor('')).toBe(PLACEHOLDER_EMAIL);
    expect(addressFor('   ')).toBe(PLACEHOLDER_EMAIL);
  });

  it('follows what they type, trimmed', () => {
    expect(endpointFor(base, ' jo@studio.dev ')).toBe('https://sendm8.com/f/jo@studio.dev');
    expect(snippetFor(base, 'jo@studio.dev')).toBe('<form action="https://sendm8.com/f/jo@studio.dev" method="POST">');
  });
});

describe('markPlaceholders', () => {
  it('finds the placeholder inside highlighted code, so the page can swap in the typed address', () => {
    document.body.innerHTML = `<pre><span>&lt;form action=</span><span>"https://sendm8.com/f/you@example.com"</span></pre>
<pre><span>"https://sendm8.com/l/you@example.com" and you@example.com</span></pre><p>you@example.com</p>`;
    const marks = markPlaceholders(document.querySelectorAll('pre'), PLACEHOLDER_EMAIL);
    expect(marks).toHaveLength(3);
    for (const m of marks) m.textContent = 'jo@studio.dev';
    const [first, second] = document.querySelectorAll('pre');
    expect(first.textContent).toBe('<form action="https://sendm8.com/f/jo@studio.dev"');
    expect(second.textContent).toBe('"https://sendm8.com/l/jo@studio.dev" and jo@studio.dev');
    // Only under the roots it was given.
    expect(document.querySelector('p')!.textContent).toBe(PLACEHOLDER_EMAIL);
  });
});

describe('isEmail', () => {
  it('accepts plain addresses and rejects partial ones', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
    expect(isEmail('not an email')).toBe(false);
  });
});

describe('rows and titles', () => {
  it('keeps every field in form order, empty ones included', () => {
    expect(rowsFor({ name: ' Sam ', email: '', message: 'Hi' })).toEqual([
      { name: 'name', value: 'Sam' },
      { name: 'email', value: '' },
      { name: 'message', value: 'Hi' },
    ]);
  });

  it('matches the Worker’s default subject', () => {
    expect(titleFor()).toBe('New submission: Contact');
    expect(titleFor('Quotes')).toBe('New submission: Quotes');
  });

  it('only sets Reply-To for a real address', () => {
    expect(replyToFor(sam)).toBe('sam@example.com');
    expect(replyToFor({ ...sam, email: 'sam@' })).toBeNull();
  });
});

describe('webhookBody', () => {
  it('has the documented shape', () => {
    const body = JSON.parse(webhookBody(sam, { id: 'sub_1', createdAt: '2026-11-02T10:00:00.000Z', referrer: 'https://yoursite.com/contact' }));
    expect(body.event).toBe('submission.created');
    expect(body.form).toEqual({ id: 'k3x9q2m7ab', name: 'Contact' });
    expect(body.submission).toMatchObject({
      id: 'sub_1',
      data: { name: 'Sam Taylor', email: 'sam@example.com', message: 'Hi!' },
      subject: null,
      replyTo: 'sam@example.com',
      referrer: 'https://yoursite.com/contact',
    });
  });
});
