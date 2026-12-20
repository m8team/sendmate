import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { urls } from '../../../worker/src/lib/urls';
import { filterFromSearch } from '../components/app/inbox/folders';
import { submissionFromSearch } from '../components/app/inbox/linked';
import { tabFromHash } from '../components/app/settings/settingsTabs';

// Every link the Worker puts in an email (worker/src/lib/urls.ts) has to land somewhere: a page this
// site builds, or a route the Worker serves itself (the digest's settings link once went to a 404).
const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** `/confirm/:token` or `app/forms/[id]` as a regex for a whole path, trailing slash optional. */
function pattern(route: string): RegExp {
  const path = route
    .replace(/\[\.\.\.\w+\]/g, '.+')
    .replace(/\[\w+\]|:\w+/g, '[^/]+')
    .replace(/\/+$/, '');
  return new RegExp(`^/${path.replace(/^\//, '')}/?$`);
}

/** Pages under web/src/pages: `app/forms/[id]/index.astro` is `/app/forms/<id>`. */
function pagePatterns(): RegExp[] {
  const dir = join(root, 'web/src/pages');
  return files(dir).map((file) =>
    pattern(
      relative(dir, file)
        .replace(/\.(astro|ts)$/, '')
        .replace(/(^|\/)index$/, ''),
    ),
  );
}

/** Paths the Worker answers itself: each router mounted in worker/src/index.ts, joined with the paths it serves. */
function workerPatterns(): RegExp[] {
  const index = read('worker/src/index.ts');
  const out = [...index.matchAll(/app\.get\("([^"]+)"/g)].map((m) => pattern(m[1]!));
  for (const [, prefix, name] of index.matchAll(/app\.route\("([^"]+)", (\w+)\)/g)) {
    const from = index.match(new RegExp(`import \\{ ${name} \\} from "\\./([^"]+)"`))?.[1];
    const file = [`worker/src/${from}.ts`, `worker/src/${from}/index.ts`].find((f) => existsSync(join(root, f)));
    if (!file) continue;
    for (const [, path] of read(file).matchAll(new RegExp(`${name}\\.get\\("([^"]+)"`, 'g'))) out.push(pattern(`${prefix.replace(/\/$/, '')}${path}`));
  }
  return out;
}

describe('links in emails', () => {
  const builders = Object.entries(urls) as [string, (...args: string[]) => string][];
  const routes = [...pagePatterns(), ...workerPatterns()];

  it('finds the routes it checks against', () => {
    expect(routes.some((r) => r.test('/app/account/email'))).toBe(true);
    expect(routes.some((r) => r.test('/confirm/abc'))).toBe(true);
    expect(routes.some((r) => r.test('/app/settings/email'))).toBe(false);
    expect(routes.some((r) => r.test('/app/lists'))).toBe(true);
  });

  it.each(builders)('%s lands on a page or a Worker route', (_, build) => {
    const { pathname } = new URL(build('https://sendm8.test', 'id1', 'id2'));
    expect(routes.filter((r) => r.test(pathname)).length, pathname).toBeGreaterThan(0);
  });

  it('opens what the link asks for once it lands', () => {
    expect(submissionFromSearch(new URL(urls.submission('https://sendm8.test', 'f1', 's1')).search)).toBe('s1');
    expect(filterFromSearch(new URL(urls.spamFolder('https://sendm8.test', 'f1')).search)).toBe('spam');
    expect(tabFromHash(new URL(urls.formNotifications('https://sendm8.test', 'f1')).hash)).toBe('notifications');
  });
});
