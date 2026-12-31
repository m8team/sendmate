import { readFileSync } from 'node:fs';
import { FRAMING_HEADERS, SECURITY_HEADERS, THANKS_PATHS } from '@sendm8/shared';
import { describe, expect, it } from 'vitest';

/** public/_headers as path → its lines, comments left out. */
function blocks(): Record<string, string[]> {
  const file = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  const found: Record<string, string[]> = {};
  let path = '';
  for (const line of file.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (/^\s/.test(line)) found[path]!.push(line.trim());
    else found[(path = line.trim())] = [];
  }
  return found;
}

describe('public/_headers', () => {
  it('sends the same security headers as the Worker', () => {
    const headers = Object.fromEntries(
      blocks()['/*']!.map((line) => {
        const at = line.indexOf(':');
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
      }),
    );
    expect(headers).toEqual(SECURITY_HEADERS);
  });

  it('lets other sites frame the thank-you page, and no other page', () => {
    const { '/*': _all, ...rest } = blocks();
    const framable = FRAMING_HEADERS.map((name) => `! ${name}`);
    expect(rest).toEqual(Object.fromEntries(THANKS_PATHS.map((path) => [path, framable])));
  });
});
