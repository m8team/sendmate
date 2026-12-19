import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ADMIN_NEW_FORMS_LAST_HOUR, ADMIN_PAGES, adminFormPath } from '@sendm8/shared';
import { describe, expect, it } from 'vitest';
import { filtersFromQuery } from './consoleRules';

const pages = fileURLToPath(new URL('../../../../pages', import.meta.url));
const pageFor = (path: string) => {
  const route = new URL(path, 'https://x.test').pathname.replace(/\/$/, '');
  return [`${pages}${route}.astro`, `${pages}${route}/index.astro`].find(existsSync);
};

describe('admin links used by ops alerts', () => {
  it('each lead to a page that exists', () => {
    for (const path of [...Object.values(ADMIN_PAGES), adminFormPath('abcdefghjk'), ADMIN_NEW_FORMS_LAST_HOUR]) {
      expect(pageFor(path), path).toBeTruthy();
    }
  });

  it('open the Live page on the last hour of new no-account forms', () => {
    const search = new URL(ADMIN_NEW_FORMS_LAST_HOUR, 'https://x.test').search;
    expect(new URLSearchParams(search).get('view')).toBe('forms');
    expect(filtersFromQuery(search)).toEqual({ window: '1h', account: 'no' });
  });
});
