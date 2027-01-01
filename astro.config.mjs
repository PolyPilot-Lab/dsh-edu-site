import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dsh-edu.com',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  i18n: {
    defaultLocale: 'zh',
    locales: ['zh', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
