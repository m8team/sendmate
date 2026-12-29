import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LOCALE, LOCALES } from '@sendm8/shared/i18n';
import { wordingFor } from '../index';
import { en } from '../messages/en';

const scripts = import.meta.glob<unknown>(['./*.ts', '!./files*.ts']);
const others = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

afterEach(() => {
  globalThis.sendm8Wording = undefined;
  vi.resetModules();
});

describe("each language's script for the <head>", () => {
  it('exists for every language but English', () => {
    expect(Object.keys(scripts).sort()).toEqual(others.map((l) => `./${l}.ts`).sort());
  });

  it.each(others)('%s hands over its own wording', async (l) => {
    await scripts[`./${l}.ts`]!();
    expect(globalThis.sendm8Wording?.locale).toBe(l);
    const { messages } = (await import(`../messages/${l}/index.ts`)) as { messages: typeof en };
    expect(wordingFor(l)).toEqual(expect.objectContaining({ signin: expect.objectContaining({ kicker: messages.signin.kicker }) }));
    expect(wordingFor(l).signin.kicker).not.toBe(en.signin.kicker);
  });

  it("falls back to English when the script didn't load, or is another language's", async () => {
    expect(wordingFor('de')).toBe(en);
    await scripts['./fr.ts']!();
    expect(wordingFor('de')).toBe(en);
  });
});
