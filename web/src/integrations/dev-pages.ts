import type { AstroIntegration } from 'astro';

/** /pages, a directory of every page and its mock states, only on the dev server: a build never has it. */
export default function devPages(): AstroIntegration {
  return {
    name: 'sendm8:dev-pages',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev') injectRoute({ pattern: '/pages', entrypoint: new URL('../dev/pages.astro', import.meta.url) });
      },
    },
  };
}
