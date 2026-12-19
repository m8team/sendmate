import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('what visitors wrote, in the admin', () => {
  it('is never rendered as HTML', () => {
    const dir = fileURLToPath(new URL('..', import.meta.url));
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.vue'));
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) expect(readFileSync(`${dir}/${file}`, 'utf8'), file).not.toMatch(/v-html|innerHTML/);
  });
});
