import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

function luminance([r, g, b]) {
  const linear = (v) => v <= 10 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4;
  return .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
}

for (const tools of [false, true]) {
  for (const theme of ['light', 'dark']) {
    test(`${tools ? '/tools/' : '/'} keeps one blue palette in ${theme} mode`, async (t) => {
      const page = await home(t, { tools, colorScheme: theme });
      assert.equal(await page.getAttribute('html', 'data-theme'), theme);
      if (tools) {
        const regions = await page.evaluate(() => {
          const fill = (selector) => {
            const style = getComputedStyle(document.querySelector(selector));
            return style.backgroundImage + style.backgroundColor;
          };
          return ['.b-tp', '.b-fp', '.b-fn', '.b-tn'].map((name) =>
            [fill('#bayesBox ' + name), fill('.legend ' + name)]);
        });
        assert.equal(new Set(regions.map(([area]) => area)).size, 4);
        for (const [area, key] of regions) assert.equal(area, key);
      } else {
        const backgrounds = await page.locator('#tools .demo-row').evaluateAll((rows) =>
          rows.map((row) => {
            const style = getComputedStyle(row);
            return [style.backgroundColor, style.backgroundImage];
          }),
        );
        assert.equal(backgrounds.length, 5);
        for (const background of backgrounds) assert.deepEqual(background, backgrounds[0]);
      }

      const surfaces = await page.evaluate((tools) => {
        // Resolve both rgb() and color-mix() results to the same sRGB channels.
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        function rgba(color) {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data];
        }
        const common = ['body', '#nav', '.small-download', '#download', '.download-action'];
        const examples = tools
          ? ['.brush-text', '#heroBoard', '.guide-links a', '.lab-tabs', '#fourierOut',
             '.spine', '.spine:nth-child(2)', '.compare .chalk', '.compare .clean']
          : ['.finals', '.download-cta', '.practice-book', '#try-it', '#tools', '.demo-row',
             '.demo-stage', '.demo-play', '.demo-progress', '#record'];
        return [...common, ...examples].map((selector) => {
          const style = getComputedStyle(document.querySelector(selector));
          return [selector, rgba(style.color), rgba(style.backgroundColor)];
        });
      }, tools);

      for (const [selector, foreground, background] of surfaces) {
        for (const [r, g, b, a] of [foreground, background]) {
          if (!a) continue;
          const neutral = Math.max(r, g, b) - Math.min(r, g, b) <= 14;
          assert.ok(neutral || (r <= g && g <= b), `${selector} has an off-palette rgb(${r}, ${g}, ${b})`);
        }
        if (['body', '.small-download', '.download-cta', '#try-it', '.guide-links a',
             '.spine', '.spine:nth-child(2)', '.compare .chalk', '.compare .clean'].includes(selector)) {
          assert.equal(background[3], 255, selector);
          const [dark, light] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
          assert.ok((light + .05) / (dark + .05) >= 4.5, `${selector} text needs more contrast`);
        }
      }
    });
  }
}
