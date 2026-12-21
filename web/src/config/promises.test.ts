import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { vsContent } from './vs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const STAYS_FREE = 'verything here stays free. If we ever add a paid plan, it’ll be for higher volumes.';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(astro|vue|ts|md)$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
  });
}

// "It's free" is true today. That there will never be a paid plan isn't ours to promise.
describe('what the site says about a paid plan', () => {
  it('never says there can’t be one', () => {
    const sources = [...['web/src', 'packages/shared/src', 'docs'].flatMap((dir) => files(join(ROOT, dir))), join(ROOT, 'README.md')];
    const ruledOut = /nothing to upgrade to|upgrade to continue|free,? forever|forever free|always be free|never (?:be )?(?:charge|a paid)|(?:have )?no plans to (?:charge|add)|we have no plans to\./i;
    expect(sources.filter((path) => ruledOut.test(readFileSync(path, 'utf8').replace('Is sendm8 free forever, or', ''))).map((path) => path.slice(ROOT.length))).toEqual([]);
  });

  it('says what stays free, on /pricing and beside the question', () => {
    for (const file of ['FairUse', 'Faq']) expect(readFileSync(join(ROOT, `web/src/components/pricing/${file}.astro`), 'utf8')).toContain(`E${STAYS_FREE}`);
    const answer = vsContent.flatMap((c) => c.faq).find((f) => f.q.startsWith('Is sendm8 free forever'))?.a;
    expect(answer).toContain(`and e${STAYS_FREE}`);
  });
});
