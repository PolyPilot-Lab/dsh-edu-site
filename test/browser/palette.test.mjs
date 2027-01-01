import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

function luminance([r, g, b]) {
  const linear = (v) => v <= 10 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4;
  return .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
}

function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + .05) / (dark + .05);
}

for (const tools of [false, true]) {
  for (const theme of ['light', 'dark']) {
    test(`${tools ? '/tools/' : '/'} keeps one blue palette in ${theme} mode`, async (t) => {
      const page = await home(t, { tools, colorScheme: theme });
      assert.equal(await page.getAttribute('html', 'data-theme'), theme);
      if (tools) {
        // At three terms, the middle band at x ≈ 1/8 contains just the thin
        // harmonic. Composite on the real card to include line transparency.
        const [paper, pixels] = await page.locator('#fourierCanvas').evaluate((plot) => {
          const { width, height } = plot;
          const ctx = new OffscreenCanvas(width, height).getContext('2d');
          ctx.fillStyle = getComputedStyle(plot.closest('.card')).backgroundColor;
          ctx.fillRect(0, 0, width, height);
          const paper = [...ctx.getImageData(0, 0, 1, 1).data];
          ctx.drawImage(plot, 0, 0);
          const band = ctx.getImageData(width * .1, height * .39, width * .05, height * .10);
          return [paper, [...band.data]];
        });
        let strongest = 1;
        for (let i = 0; i < pixels.length; i += 4) {
          strongest = Math.max(strongest, contrast(paper, pixels.slice(i, i + 3)));
        }
        assert.ok(strongest >= 3, 'The thin harmonic must stand out from the lab surface');
        await page.click('#tab-matrix');
        await page.click('#matrixNext');
        const row = page.locator('#matrix .row-hot');
        assert.equal(await row.count(), 4);
        assert.equal(await row.first().evaluate((el) => getComputedStyle(el).textDecorationLine), 'underline');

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
             '.spine', '.spine:nth-child(2)', '.compare .chalk', '.compare .clean', '.matrix .row-hot', '.matrix .pivot']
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
             '.spine', '.spine:nth-child(2)', '.compare .chalk', '.compare .clean', '.matrix .row-hot', '.matrix .pivot'].includes(selector)) {
          assert.equal(background[3], 255, selector);
          assert.ok(contrast(foreground, background) >= 4.5, `${selector} text needs more contrast`);
        }
      }
    });
  }
}
