import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const width of [320, 390, 768, 1440]) {
  test(`GitHub sits beside download and both Star invitations reach the app at ${width}px`, async (t) => {
    const page = await home(t, { width, height: 800 });
    const buttons = page.locator('#nav .github, .study-actions .github, .download-links .github');
    const stars = page.locator('.practice .star-link, #download .star-link');
    assert.equal(await buttons.count(), 3);
    assert.equal(await stars.count(), 2);
    for (const button of await buttons.all()) {
      const icon = await button.locator('svg').boundingBox();
      assert.ok(icon.width >= 18 && icon.height >= 18, 'The GitHub mark must fit inside the button');
    }
    const links = buttons.or(stars);
    for (const link of await links.all()) {
      assert.equal(await link.getAttribute('href'), 'https://github.com/PolyPilot-Lab/dsh-edu');
      assert.equal(await link.getAttribute('target'), '_blank');
      const bounds = await link.boundingBox();
      assert.ok(bounds.width >= 32 && bounds.height >= 32 && bounds.x >= 0 && bounds.x + bounds.width <= width);
    }
    const art = await page.locator('.practice picture img').evaluate(async (img) => {
      await img.decode();
      return img.currentSrc;
    });
    const cut = width <= 760 ? 'tall' : 'wide';
    assert.equal(art, new URL('art/bamboo-' + cut + '.webp', page.url()).href);
    const download = await page.locator('.study-actions .download-cta').boundingBox();
    const github = await page.locator('.study-actions .github').boundingBox();
    assert.ok(download.x + download.width <= github.x);
    assert.ok(Math.abs(download.y + download.height / 2 - github.y - github.height / 2) <= 1);
    assert.ok(github.y + github.height <= 800);
    assert.ok((await stars.first().boundingBox()).y < 800);
    assert.ok((await stars.allTextContents()).every((s) => s.includes('Star')));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  });
}

test('the lecture and the independent attempt stay together through a theme change', async (t) => {
  const page = await home(t, { width: 390, colorScheme: 'light' });
  await page.click('#try-it');
  await page.fill('#result', '27');
  await page.press('#result', 'Enter');
  await page.click('[data-theme-toggle]');
  assert.match(await page.getAttribute('#records #client-source', 'src'), /source-dark\.png$/);
  assert.equal(await page.innerText('#records #reason'), '一次答对');
  await page.click('#download .download-help summary');
  assert.equal(await page.isVisible('.download-help li:first-child'), true);
});

test('scratch annotations stay registered with all four original lines', async (t) => {
  for (const width of [320, 1280]) {
    const page = await home(t, { width });
    await page.press('#home-scratch-split', 'End');
    const [original, corrections] = await page.locator('#demo-scratch .lines').evaluateAll((groups) =>
      groups.map((lines) => Array.from(lines.children, (line) => {
        const { x, y, width, height } = line.getBoundingClientRect();
        return [x, y, width, height];
      })),
    );
    assert.equal(original.length, 4);
    assert.deepEqual(corrections, original);
    const number = await page.locator('#demo-scratch .lines strong').boundingBox();
    const ink = await page.locator('#demo-scratch .corrections svg').boundingBox();
    // The circle occupies the first 60 of the 116 SVG units; the rest is an arrow.
    assert.ok(Math.abs(number.x + number.width / 2 - (ink.x + ink.width * 30 / 116)) < 3);
  }
});
