import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const tools of [false, true]) {
  test(`${tools ? '/tools/' : '/'} text uses the shared handwriting font in both themes`, async (t) => {
    const page = await home(t, { tools, width: 320, colorScheme: 'light' });
    // Computed font-family alone cannot detect missing characters in a WOFF2 subset.
    const session = await page.context().newCDPSession(page);
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    // Exercise even the initially hidden text (other experiments, answers and dialogs).
    await page.evaluate(() => {
      const sample = document.createElement('span');
      sample.id = 'font-sample';
      sample.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none;overflow:hidden';
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const chars = new Set();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement.closest('script, style')) {
          for (const char of node.data.trim()) chars.add(char);
        }
      }
      sample.textContent = [...chars].join('');
      document.body.append(sample);
    });
    const { root } = await session.send('DOM.getDocument');
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: [
        '#font-sample', '.nav .brand', 'h1 .line', 'h1 .brush-text', '#practice-title > span', 'h2',
        '.download-edition span', '.download-terms', '#current', '.demo-title', '.demo-play span',
        '#formulaText', '#areaReadout', '#fourierOut', '.qtitle',
      ].join(', '),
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
        assert.deepEqual(fonts.map((f) => f.isCustomFont && f.familyName), ['StudyNotes'], JSON.stringify(fonts));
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

test('handwriting leaves room for the formula and keeps the lecture slider still', async (t) => {
  const tools = await home(t, { tools: true });
  const boxes = await tools.locator('.voice-ink .v-term').evaluateAll((terms) =>
    terms.map((term) => {
      const { x, width } = term.getBBox();
      return [x, x + width];
    }),
  );
  assert.equal(boxes.length, 7);
  for (const [i, box] of boxes.entries()) {
    assert.ok(box[0] >= (boxes[i - 1]?.[1] ?? 0) && box[1] <= 800, JSON.stringify(boxes));
  }

  const page = await home(t, { width: 320 });
  const slider = page.locator('#home-reference');
  const top = async () => slider.evaluate((el) => el.getBoundingClientRect().top);
  const initial = await top();
  for (const step of [2, 3, 4, 1]) {
    await slider.evaluate((el, step) => {
      el.valueAsNumber = step;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, step);
    assert.equal(await top(), initial);
    const lit = page.locator('#demo-source mark.lit');
    assert.equal(await lit.textContent(), ['uniform stellar disk', 'non-grazing transit', 'combined light dips by 0.8%', '20% of the baseline flux'][step - 1]);
    assert.equal(await page.textContent('#lecture-tip'), await lit.getAttribute('data-note'));
  }
});
