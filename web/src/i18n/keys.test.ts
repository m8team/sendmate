import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { en } from './messages/en';

const SRC = fileURLToPath(new URL('..', import.meta.url));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(astro|vue)$/.test(name) ? [path] : [];
  });
}

function lookup(path: string): unknown {
  let node: unknown = en;
  for (const part of path.split('.')) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  return node;
}

describe('dashboard catalogue', () => {
  it('has a string for every key the markup asks for', () => {
    const missing: string[] = [];
    for (const file of files(SRC)) {
      const source = readFileSync(file, 'utf8');
      const keys = [
        ...[...source.matchAll(/data-t(?:-html)?="([\w.]+)"/g)].map((m) => m[1]!),
        ...[...source.matchAll(/data-t-attr="([^"]+)"/g)].flatMap((m) => m[1]!.split(',').map((pair) => pair.split(':')[1]!.trim())),
        ...[...source.matchAll(/(?<![\w:-])(?:titleKey|t)\s*[=:]\s*["']([a-z]\w*\.[\w.]+)["']/g)].map((m) => m[1]!),
      ];
      for (const key of keys) if (typeof lookup(key) !== 'string') missing.push(`${file.slice(SRC.length)}: ${key}`);
    }
    expect(missing).toEqual([]);
  });
});
