import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { home } from './home.mjs';

const counts = JSON.parse(await readFile(new URL('../../dist/credits.json', import.meta.url), 'utf8'));
for (const [width, tools] of [[320, false], [1280, true]]) {
  test(`credits include team, both upstream projects and dated counts without JavaScript at ${width}px`, async (t) => {
    const page = await home(t, { width, tools, javaScriptEnabled: false });
    const credits = page.locator('footer #credits');
    assert.equal(await credits.locator('p a').first().getAttribute('href'), 'https://github.com/PolyPilot-Lab');
    assert.match(await credits.locator('p').innerText(), /试卷拆题、原页核对和换题复测/);
    assert.equal(await credits.locator('time').getAttribute('datetime'), counts.asOf);
    assert.equal(await credits.locator('li').count(), 2);
    for (const [repo, role] of [['ccch1mneyyy/dsh-Go', '提供跨平台客户端'], ['SenmuuuuW/dsh-Grind', '启发了白板']]) {
      const link = credits.locator(`a[href="https://github.com/${repo}"]`);
      const text = await link.innerText();
      assert.ok(text.includes(role));
      assert.ok(text.includes(counts[repo].stars.toLocaleString('en-US') + ' Stars'));
      assert.ok(text.includes(counts[repo].forks.toLocaleString('en-US') + ' Forks'));
      const box = await link.boundingBox();
      assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
      assert.ok(await link.evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
  });
}
