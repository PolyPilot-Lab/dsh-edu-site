import { defineConfig } from 'astro/config';

const site = new URL(process.env.SITE_URL ?? 'https://dsh-edu.com/');

export default defineConfig({
  site: site.origin,
  base: site.pathname,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  vite: {
    build: {
      // Ship the small, single-use board with the page. Keep tools and fonts cacheable.
      assetsInlineLimit(path, bytes) {
        if (/(^|\/)Practice\.astro.*\.js$/.test(path)) return bytes.length <= 18 * 1024;
      },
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
