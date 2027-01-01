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
