import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';

const site = new URL(process.env.SITE_URL ?? 'https://dsh-edu.com/');

export default defineConfig({
  site: site.origin,
  base: site.pathname,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  vite: {
    build: {
      rolldownOptions: {
        output: {
          comments: { legal: true },
          // Lenis ships its license separately from its JavaScript.
          banner({ moduleIds }) {
            if (!moduleIds.some(id => id.includes('/node_modules/lenis/'))) return '';
            return '/*!\n' + readFileSync('node_modules/lenis/LICENSE', 'utf8') + '\n*/';
          },
        },
      },
    },
  },
  i18n: {
    defaultLocale: 'zh',
    locales: ['zh', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
