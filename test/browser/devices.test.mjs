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
    assert.equal(await choices.count(), 3);
    for (const [file, label] of [[release.android, /Android 手机和平板.*arm64-v8a/s], [release.macos, /macOS.*Apple 芯片/s]]) {
      const link = page.locator(`#download a[href="${file.url}"]`);
      assert.match(await link.innerText(), label);
      assert.ok((await link.innerText()).includes(Math.round(file.bytes / 1024 ** 2) + ' MiB'));
    }
    const web = page.locator('#download .web-trial');
    assert.match(await web.innerText(), /iPhone.*iPad.*Windows.*Linux/s);
    const url = new URL(await web.getAttribute('href'), page.url());
    assert.equal(url.href, new URL('#demo-labs', tools ? new URL('../', page.url()) : page.url()).href);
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

test('the mobile web link starts an interactive example without loading the film', async (t) => {
  const page = await home(t, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.tap('.platforms a');
  assert.equal(new URL(page.url()).hash, '#demo-labs');
  const slider = page.locator('#home-fourier');
  await slider.press('End');
  assert.equal(await slider.inputValue(), '15');
  assert.equal(await page.locator('#client-demo video').getAttribute('src'), null);
});
