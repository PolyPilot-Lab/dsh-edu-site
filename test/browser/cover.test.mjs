import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const width of [320, 390, 768, 1440]) {
  test(`the GitHub button and both Star invitations reach the app at ${width}px`, async (t) => {
    const page = await home(t, { width, height: 800 });
    const links = page.locator('#nav .github, .practice .star-link, #download .star-link');
    assert.equal(await links.count(), 3);
    for (const link of await links.all()) {
      assert.equal(await link.getAttribute('href'), 'https://github.com/PolyPilot-Lab/dsh-edu');
      assert.equal(await link.getAttribute('target'), '_blank');
      const bounds = await link.boundingBox();
      assert.ok(bounds.width >= 32 && bounds.height >= 32 && bounds.x >= 0 && bounds.x + bounds.width <= width);
    }
    assert.ok((await links.nth(1).boundingBox()).y < 800);
    assert.ok((await page.locator('.star-link').allTextContents()).every((s) => s.includes('Star')));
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
  }
});
