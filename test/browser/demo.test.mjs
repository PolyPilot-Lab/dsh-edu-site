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

async function serveFilm(page) {
  // Mirror the byte-range responses used by static hosting for seeking.
  await page.route(/\.mp4(?:\?|$)/, async (route) => {
    const path = new URL(route.request().url()).pathname.split('/').pop();
    const body = await readFile(new URL('../../dist/demo/' + path, import.meta.url));
    const from = Number(route.request().headers().range?.match(/^bytes=(\d+)-/)?.[1] ?? 0);
    await route.fulfill({
      status: 206, contentType: 'video/mp4', body: body.subarray(from),
      headers: { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${body.length - 1}/${body.length}` },
    });
  });
}

for (const [width, height, cut] of [[1280, 800, 'wide'], [320, 568, 'tall']]) {
  test(`client demo loads only the chosen ${cut} film on demand`, async (t) => {
    const page = await home(t, { width, height });
    const video = page.locator('#client-demo video');
    const action = page.locator('#tools #watch-demo');
    const close = page.getByRole('button', { name: '关闭视频' });
    const loaded = () => page.evaluate(() =>
      performance.getEntriesByType('resource').filter((e) => new URL(e.name).pathname.endsWith('.mp4')).length);
    assert.equal(await action.innerText(), '看 30 秒演示');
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
    await serveFilm(page);
    const [request] = await Promise.all([page.waitForRequest(/\.mp4(?:\?|$)/), action.click()]);
    assert.equal(request.url(), new URL(`demo/dsh-edu-${cut}.mp4?cut=30s`, page.url()).href);
    await page.waitForFunction(() => document.querySelector('#client-demo video').readyState >= 2);
    const media = await video.evaluate((v) => [v.videoWidth, v.videoHeight, v.duration]);
    assert.deepEqual(media.slice(0, 2), cut === 'wide' ? [1024, 576] : [576, 1024]);
    assert.ok(Math.abs(media[2] - 30) < 0.1);
    const header = page.locator('#client-demo form');
    const fits = await header.evaluate((form) => {
      const compact = [...form.querySelectorAll('strong, p, #demo-lesson, #demo-try')].every((label) => {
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
    await page.waitForFunction(() => document.querySelector('#client-demo video').currentTime >= 268 / 30 - 0.1);
    assert.ok(await video.evaluate((v) => v.currentTime < 10));
    // Take over the visible value at the start, middle and tail of the drag.
    // Simply inspecting the experiment must not overwrite the homepage value.
    const slider = page.locator('#home-fourier');
    const before = await slider.inputValue();
    const toggle = page.locator('#demo-try');
    for (const [frame, count] of [[403, 1], [457, 6], [458, 7], [500, 14], [522, 15]]) {
      await video.evaluate((v, frame) => { v.pause(); v.currentTime = (frame + 0.5) / 30; }, frame);
      await page.waitForFunction(() => !document.querySelector('#client-demo video').seeking);
      await toggle.click();
      assert.equal(await slider.inputValue(), String(count));
      assert.equal(await page.innerText('#film-lab .home-reading'), count + ' 项');
      await toggle.click();
      assert.equal(await slider.inputValue(), before);
    }
    // Returning to the film's suggested value after a manual edit is a choice too.
    await video.evaluate((v) => { v.pause(); v.currentTime = 458.5 / 30; });
    await page.waitForFunction(() => !document.querySelector('#client-demo video').seeking);
    await toggle.click();
    await slider.press('ArrowRight');
    await slider.press('ArrowLeft');
    await toggle.click();
    assert.equal(await slider.inputValue(), '7');
    await video.evaluate((v) => { v.currentTime = v.duration - 0.2; });
    await page.waitForFunction(() => document.querySelector('#client-demo video').ended);
    await page.getByRole('button', { name: '动手试试' }).click();
    await page.locator('#home-fourier').press('Home');
    assert.equal(await page.inputValue('#home-fourier'), '1');
    assert.equal(await page.innerText('#home-overshoot'), '过冲 13.66%');
    await page.getByRole('button', { name: '重播演示' }).click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#client-demo video');
      return !v.paused && v.currentTime < 1;
    });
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

test('try the same live Fourier slider without resetting the film or changing the homepage lab', async (t) => {
  const page = await home(t, { width: 320, height: 568 });
  const video = page.locator('#client-demo video');
  const toggle = page.locator('#demo-try');
  const slider = page.locator('#home-fourier');
  const wave = () => page.getAttribute('#home-wave', 'd');
  await page.locator('#home-tab-bayes').click();
  await page.locator('#watch-demo').click();
  await page.waitForFunction(() => document.querySelector('#client-demo video').currentTime > 0);
  await toggle.click();
  assert.equal(await video.evaluate((v) => v.paused), true);
  const position = await video.evaluate((v) => v.currentTime);
  assert.equal(await slider.evaluate((el) => el === document.activeElement), true);
  assert.equal(await page.locator('#film-lab #home-wave').count(), 1);
  const box = await slider.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y + box.height <= 568);
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '1');
  const first = await wave();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 9, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 9, y, { steps: 14 });
  await page.mouse.up();
  assert.equal(await slider.inputValue(), '15');
  assert.equal(await slider.getAttribute('aria-valuetext'), '15 项');
  assert.notEqual(await wave(), first);
  assert.equal(await video.evaluate((v) => v.currentTime), position);
  await toggle.click();
  await page.waitForFunction((start) => document.querySelector('#client-demo video').currentTime > start, position);
  assert.equal(await page.locator('#home-panel-fourier #home-wave').count(), 1);
  await toggle.click();
  await slider.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#client-demo video').hasAttribute('src'));
  assert.equal(await page.getAttribute('#home-tab-bayes', 'aria-selected'), 'true');
  await page.locator('#home-tab-fourier').click();
  assert.equal(await slider.inputValue(), '14');
  assert.equal(await page.locator('#home-panel-fourier .home-reading').textContent(), '14 项');
});

for (const [key, frame, count, exit] of [['Home', 403, '1', 'resume'], ['End', 522, '15', 'close']]) {
  test(`confirm the film slider limit with ${key} and ${exit} without losing the choice`, async (t) => {
    const page = await home(t);
    await serveFilm(page);
    await page.click('#watch-demo');
    const video = page.locator('#client-demo video');
    await page.waitForFunction(() => document.querySelector('#client-demo video').readyState >= 2);
    await video.evaluate((v, frame) => { v.pause(); v.currentTime = (frame + 0.5) / 30; }, frame);
    await page.waitForFunction(() => !document.querySelector('#client-demo video').seeking);
    await page.click('#demo-try');
    const slider = page.locator('#home-fourier');
    assert.equal(await slider.inputValue(), count);
    await slider.press(key);
    if (exit === 'resume') await page.click('#demo-try');
    else await page.keyboard.press('Escape');
    await page.locator('#home-panel-fourier #home-fourier').waitFor({ state: 'attached' });
    assert.equal(await slider.inputValue(), count);
    assert.equal(await slider.getAttribute('aria-valuetext'), count + ' 项');
  });
}
