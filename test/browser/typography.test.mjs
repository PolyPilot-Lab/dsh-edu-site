import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const tools of [false, true]) {
  test(`${tools ? '/tools/' : '/'} headings use one complete font in both themes`, async (t) => {
    const page = await home(t, { tools, width: 320, colorScheme: 'light' });
    // Computed font-family alone cannot detect missing characters in a WOFF2 subset.
    const session = await page.context().newCDPSession(page);
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const { root } = await session.send('DOM.getDocument');
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: 'h1 .line, h1 .brush-text, #practice-title > span, h2',
    });
    assert.ok(nodeIds.length > 2);
    for (const theme of ['light', 'dark']) {
      await page.evaluate(async (theme) => {
        document.documentElement.dataset.theme = theme;
        await document.fonts.ready;
      }, theme);
      const sections = await page.locator('h2').evaluateAll((nodes) =>
        nodes.map((node) => {
          const style = getComputedStyle(node);
          return [style.fontWeight, style.fontSize, style.lineHeight];
        }),
      );
      assert.equal(sections[0][0], '600');
      for (const section of sections) assert.deepEqual(section, sections[0]);
      for (const nodeId of nodeIds) {
        const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
        assert.deepEqual(fonts.map((f) => f.isCustomFont && f.familyName), ['StudySerif']);
      }
    }
    if (tools) {
      // A line break just before “ab？” used to move the rest of the page as the font loaded.
      const lines = await page.locator('#voice h2').evaluate((node) =>
        Math.round(node.offsetHeight / parseFloat(getComputedStyle(node).lineHeight)),
      );
      assert.equal(lines, 1);
    }
  });
}

test('all seven demo titles use the same interface typography', async (t) => {
  const page = await home(t, { width: 390 });
  const titles = await page.locator('.demo-panel h3').evaluateAll((nodes) =>
    nodes.map((node) => {
      const style = getComputedStyle(node);
      return [style.fontFamily, style.fontWeight, style.fontSize, style.lineHeight];
    }),
  );
  assert.equal(titles.length, 7);
  assert.equal(titles[0][0], await page.evaluate(() => getComputedStyle(document.body).fontFamily));
  for (const title of titles) assert.deepEqual(title, titles[0]);
});
