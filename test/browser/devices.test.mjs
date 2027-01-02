import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { home } from './home.mjs';

const release = JSON.parse(await readFile(new URL('../../dist/release.json', import.meta.url), 'utf8'));
for (const [width, height, tools] of [
  [320, 568, false], [844, 390, false], [768, 1024, true], [1440, 900, true],
]) {
  test(`device options remain readable at ${width}×${height} with scripts off`, async (t) => {
    const page = await home(t, { width, height, tools, javaScriptEnabled: false });
    const choices = page.locator('#download .dl');
    assert.equal(await choices.count(), 2);
    assert.equal(await page.locator('#trial, a[href$="#trial"]').count(), 0);
    for (const [file, label] of [[release.android, /Android 手机和平板.*arm64-v8a/s], [release.macos, /macOS.*Apple 芯片/s]]) {
      const link = page.locator(`#download a[href="${file.url}"]`);
      assert.match(await link.innerText(), label);
      assert.ok((await link.innerText()).includes(Math.round(file.bytes / 1024 ** 2) + ' MiB'));
    }
    for (const link of await choices.all()) {
      assert.ok(await link.evaluate((el) => {
        const { left, right, height } = el.getBoundingClientRect();
        return left >= 0 && right <= innerWidth && height >= 44 && el.scrollWidth <= el.clientWidth;
      }));
    }
    await page.locator('.download-help summary').click();
    assert.match(await page.locator('.download-help').innerText(), /未提供.*Intel Mac/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  });
}

test('the mobile download button goes straight to the installers without loading the film', async (t) => {
  const page = await home(t, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.tap('.study-actions .download-cta');
  assert.equal(new URL(page.url()).hash, '#download');
  assert.equal(await page.locator('#download .dl').count(), 2);
  assert.equal(await page.locator('#client-demo video').getAttribute('src'), null);
});
