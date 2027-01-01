import assert from 'node:assert/strict';
import { after, before } from 'node:test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const dist = new URL('../../dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
const base = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]);
let browser;

before(async () => {
  const options = process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' };
  browser = await chromium.launch(options);
});
after(async () => browser?.close());

// Only exercise this build. No dev server, external fonts or production requests.
export async function home(t, { width = 1280, height = 800, delayed = false, tools = false, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', ...options });
  const errors = [];
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(base.href) || (!tools && route.request().resourceType() === 'script')) {
      errors.push(url);
      return route.abort();
    }
    if (url === base.href + 'tools/') {
      return route.fulfill({ path: fileURLToPath(new URL('tools/index.html', dist)) });
    }
    if (url === base.href) {
      // Hold module execution until the test has inspected the server-rendered pose.
      const body = delayed ? html.replaceAll('type="module"', 'type="text/deferred"') : html;
      return route.fulfill({ body, contentType: 'text/html; charset=utf-8' });
    }
    await route.fulfill({ path: fileURLToPath(new URL(url.slice(base.href.length), dist)) });
  });
  if (options.reducedMotion === 'no-preference') {
    // The site's low-end tier skips autoplay. Keep CI independent of host CPU count.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
      Object.defineProperty(navigator, 'deviceMemory', { value: 8 });
    });
    await page.clock.install({ time: 100000 });
    await page.clock.pauseAt(110000);
  }
  await page.goto(tools ? base.href + 'tools/' : base.href);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

export async function mount(page) {
  await page.evaluate(() => {
    for (const old of document.querySelectorAll('script[type="text/deferred"]')) {
      const script = document.createElement('script');
      script.type = 'module';
      script.textContent = old.textContent;
      old.replaceWith(script);
    }
  });
  await page.locator('#play').waitFor();
}
