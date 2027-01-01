import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const [phase, time, label] of [
  ['intro', 1400, '继续'],
  ['reading delay', 5000, '重播'],
  ['midpoint preview', 12000, '继续'],
]) {
  test(`watching the film holds the board during the ${phase}`, async (t) => {
    // Keep the board and the poster in view together. Scrolling off the board
    // intentionally clears the idle rectangles before a click can pause them.
    const page = await home(t, { height: 1600, reducedMotion: 'no-preference' });
    const board = () => page.evaluate(() =>
      ['#written', '#bars', '#equation', '#explain'].map((id) => document.querySelector(id).innerHTML),
    );
    await page.clock.runFor(time);
    if (phase === 'midpoint preview') assert.equal(await page.locator('#bars rect').count(), 2);
    const before = await board();
    await page.click('#watch-demo');
    await page.clock.runFor(8600);
    assert.equal(await page.locator('#client-demo').isVisible(), true);
    assert.deepEqual(await board(), before);
    await page.keyboard.press('Escape');
    await page.clock.runFor(9000);
    assert.deepEqual(await board(), before);
    assert.equal(await page.innerText('#play span'), label);
    await page.click('#play');
    await page.clock.runFor(1800);
    assert.notDeepEqual(await board(), before);
  });
}

test('scrolling to the film clears the idle preview and opening it prevents another one', async (t) => {
  const page = await home(t, { reducedMotion: 'no-preference' });
  await page.clock.runFor(12000);
  const bars = page.locator('#bars rect');
  assert.equal(await bars.count(), 2);
  await page.click('.nav-tools');
  await bars.first().waitFor({ state: 'detached' });
  await page.click('#watch-demo');
  assert.ok(await page.isVisible('#client-demo'));
  await page.keyboard.press('Escape');
  await page.locator('#plot').scrollIntoViewIfNeeded();
  await page.clock.runFor(14000);
  assert.equal(await bars.count(), 0);
  assert.equal(await page.innerText('#play span'), '重播');
});

for (const [width, height, cut] of [[1280, 800, 'wide'], [320, 568, 'tall']]) {
  test(`client demo loads only the chosen ${cut} film on demand`, async (t) => {
    const page = await home(t, { width, height });
    const video = page.locator('#client-demo video');
    const action = page.locator('#tools #watch-demo');
    const close = page.getByRole('button', { name: '关闭视频' });
    const loaded = () => page.evaluate(() =>
      performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.mp4')).length);
    assert.equal(await loaded(), 0);
    assert.equal(await video.getAttribute('src'), null);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const sections = await page.locator('main > section').evaluateAll((els) => els.map((el) => el.id));
    assert.deepEqual(sections.slice(0, 3), ['top', 'tools', 'records']);
    assert.ok((await action.boundingBox()).y >= height, 'The film should follow the first screen');
    await page.click('.nav-tools');
    await page.waitForURL('**/#tools');
    const nav = await page.locator('#nav').boundingBox();
    const entry = await action.boundingBox();
    assert.ok(entry.y >= nav.y + nav.height && entry.y + entry.height <= height);
    assert.equal(await loaded(), 0, 'Jumping to the poster must not fetch a film');
    assert.equal(await video.getAttribute('src'), null);
    // Mirror the byte-range responses used by static hosting for seeking.
    await page.route('**/*.mp4', async (route) => {
      const path = new URL(route.request().url()).pathname.split('/').pop();
      const body = await readFile(new URL('../../dist/demo/' + path, import.meta.url));
      const from = Number(route.request().headers().range?.match(/^bytes=(\d+)-/)?.[1] ?? 0);
      await route.fulfill({
        status: 206, contentType: 'video/mp4', body: body.subarray(from),
        headers: { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${body.length - 1}/${body.length}` },
      });
    });
    const [request] = await Promise.all([page.waitForRequest('**/*.mp4'), action.click()]);
    assert.equal(request.url(), new URL(`demo/dsh-edu-${cut}.mp4`, page.url()).href);
    await page.waitForFunction(() => document.querySelector('#client-demo video').readyState >= 2);
    const media = await video.evaluate((v) => [v.videoWidth, v.videoHeight, v.duration]);
    assert.deepEqual(media.slice(0, 2), cut === 'wide' ? [1024, 576] : [576, 1024]);
    assert.ok(Math.abs(media[2] - 42) < 0.1);
    const header = page.locator('#client-demo form');
    const fits = await header.evaluate((form) => {
      const compact = [...form.querySelectorAll('strong, p, #demo-lesson')].every((label) => {
        const range = document.createRange();
        range.selectNodeContents(label);
        // Font fallback can split a single line into more than one glyph run.
        const rects = [...range.getClientRects()];
        return rects.length > 0 && rects.every((r) => r.top < rects[0].bottom && r.bottom > rects[0].top);
      });
      const tappable = [...form.querySelectorAll('button')].every(
        (el) => el.offsetWidth >= 44 && el.offsetHeight >= 44,
      );
      return compact && tappable && form.scrollWidth <= form.clientWidth;
    });
    assert.ok(fits, 'Player heading, note and touch controls must fit without wrapping');
    const box = await page.locator('#client-demo').boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    await page.locator('#demo-lesson').click();
    await page.waitForFunction(() => document.querySelector('#client-demo video').currentTime >= 286 / 30 - 0.1);
    await page.setViewportSize({ width: height, height: width });
    assert.equal(await video.evaluate((v) => v.src), request.url());
    await page.keyboard.press('Escape');
    // The browser restores focus before the asynchronous dialog close event.
    await page.waitForFunction(() => !document.querySelector('#client-demo video').hasAttribute('src'));
    assert.equal(await video.evaluate((v) => v.paused), true);
    assert.equal(await action.evaluate((el) => el === document.activeElement), true);
    await action.click();
    assert.notEqual(await video.evaluate((v) => v.src), request.url());
    await close.click();
    await page.waitForFunction(() => !document.querySelector('#client-demo video').hasAttribute('src'));
    assert.equal(await action.evaluate((el) => el === document.activeElement), true);
  });
}
