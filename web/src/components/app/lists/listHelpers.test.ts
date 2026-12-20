import { describe, expect, it } from 'vitest';
import { countUrl, fieldsLine, signUpSnippet } from './listHelpers';

describe('list helpers', () => {
  it('writes a sign-up form for the endpoint', () => {
    expect(signUpSnippet('https://sendm8.com/l/k3x9q2m7ab', 'Join the waitlist')).toBe(
      '<form action="https://sendm8.com/l/k3x9q2m7ab" method="POST"><input type="email" name="email" required> <button>Join the waitlist</button></form>',
    );
    expect(signUpSnippet('https://sendm8.com/l/k3x9q2m7ab', 'Sign <me> up')).toContain('<button>Sign &lt;me&gt; up</button>');
  });

  it('points at the public count', () => {
    expect(countUrl('https://sendm8.com/l/k3x9q2m7ab')).toBe('https://sendm8.com/l/k3x9q2m7ab/count');
  });

  it('puts extra fields on one line', () => {
    expect(
      fieldsLine([
        ['company', 'Acme'],
        ['role', 'CTO'],
      ]),
    ).toBe('company: Acme · role: CTO');
    expect(fieldsLine([])).toBe('');
  });
});
