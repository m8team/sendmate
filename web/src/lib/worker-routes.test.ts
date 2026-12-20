import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Static assets answer first: a path only reaches the Worker when `assets.run_worker_first` in
 * wrangler.jsonc lists it. The Worker's own tests call it directly, so a route missing from that list
 * passes them all and then answers 404 on the live site. This reads both files and checks every route
 * the Worker mounts is listed.
 */
const read = (path: string) => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), 'utf8');

// wrangler.jsonc only uses whole-line // comments (docker/make-config.mjs relies on the same).
const config = JSON.parse(
  read('wrangler.jsonc')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n'),
) as { assets: { run_worker_first: string[] } };
const workerFirst = config.assets.run_worker_first;

const covered = (path: string) =>
  workerFirst.some((pattern) => (pattern.endsWith('/*') ? path === pattern.slice(0, -2) || path.startsWith(pattern.slice(0, -1)) : path === pattern));

describe('run_worker_first', () => {
  it('lists every route group the Worker mounts', () => {
    const index = read('worker/src/index.ts');
    const mounts = [...index.matchAll(/app\.route\("(\/[^"]+)"/g)].map((m) => m[1]!);
    expect(mounts).toContain('/verdict');
    // A group's routes all have something after the prefix (a token, an id), except the ones listed bare.
    const missing = mounts.filter((prefix) => !covered(`${prefix}/x`) && !covered(prefix));
    expect(missing).toEqual([]);
  });

  it('lists the pages the Worker renders itself, which have no static page behind them', () => {
    for (const path of ['/verify/token', '/health', '/unsubscribe/token', '/verdict/token', '/confirm/token', '/language/token', '/l/list/count', '/f/status/token']) {
      expect(covered(path), path).toBe(true);
    }
  });

  it('sends the Lists page and every list page to the Worker, which serves their static shells', () => {
    // A bare /app/lists that the asset handler answered first would still land: it redirects to /app/lists/.
    for (const path of ['/app/lists/', '/app/lists/k3x9q2m7ab', '/app/lists/k3x9q2m7ab/settings']) {
      expect(covered(path), path).toBe(true);
    }
    const shell = read('worker/src/routes/app-shell.ts');
    expect(shell).toContain('listShellRoutes.get("/", listsPage)');
    expect(read('worker/src/index.ts')).toContain('app.get("/app/lists/", listsPage)');
  });
});
