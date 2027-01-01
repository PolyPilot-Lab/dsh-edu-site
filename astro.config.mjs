import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dsh-edu.com',
  trailingSlash: 'ignore',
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
