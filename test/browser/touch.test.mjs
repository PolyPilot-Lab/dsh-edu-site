import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

// Dispatch touch input through Chromium so native slider input, scrolling,
// pointer capture and cancellation run in the order a browser actually uses.
async function touchscreen(page) {
  const client = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  return async (x, y, dx, dy, pinch = false) => {
    for (let i = 0; i <= 6; i++) {
      const points = [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6, id: 1 }];
      if (pinch) points.push({ x: x - 42 - (dx * i) / 6, y, id: 2 });
      await send(i ? 'touchMove' : 'touchStart', points);
    }
    await send('touchEnd', []);
  };
}

const phone = { width: 390, height: 844, hasTouch: true, isMobile: true };
async function track(page) {
  const slider = page.locator('#limit');
  await slider.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await slider.boundingBox();
  return { left: x + 10, right: x + width - 10, middle: x + width / 2, y: y + height / 2 };
}

for (const lab of [false, true]) {
  test(`scrolling across the ${lab ? 'rectangle count' : 'bound'} keeps the chosen value`, async (t) => {
    const p = await home(t, phone);
    const swipe = await touchscreen(p);
    if (lab) await p.tap('#follow');
    const { left, y } = await track(p);
    const before = await p.inputValue('#limit');
    const initial = await p.evaluate(() => scrollY);
    await swipe(left + 8, y, 0, -160);
    await p.waitForFunction((start) => scrollY > start, initial);
    assert.equal(await p.inputValue('#limit'), before);
    assert.equal(await p.locator('#bars rect').count(), lab ? Number(before) : 0);
  });
}

test('a tap and a horizontal drag still adjust both controls', async (t) => {
  const p = await home(t, phone);
  const swipe = await touchscreen(p);
  const slider = await track(p);
  await swipe(slider.middle, slider.y, 0, 0);
  assert.equal(await p.inputValue('#limit'), '1.5');
  await swipe(slider.middle, slider.y, slider.right - slider.middle, 0);
  assert.equal(await p.inputValue('#limit'), '2');
  await p.tap('#follow');
  const { left, y, right } = await track(p);
  await swipe(left, y, 0, 0);
  assert.equal(await p.locator('#bars rect').count(), 1);
  await swipe(left, y, right - left, 0);
  assert.equal(await p.locator('#bars rect').count(), 32);
});

test('pinching the graph does not drag the bound', async (t) => {
  const p = await home(t, phone);
  const swipe = await touchscreen(p);
  const point = await p.evaluate(() => {
    const { x, y } = new DOMPoint(378, 136).matrixTransform(document.querySelector('#plot').getScreenCTM());
    return { x, y };
  });
  await swipe(point.x, point.y, 0, 0);
  assert.equal(await p.inputValue('#limit'), '1.5');
  await swipe(point.x, point.y, 60, 0, true);
  await p.waitForFunction(() => visualViewport.scale > 1);
  assert.equal(await p.inputValue('#limit'), '1.5');
  assert.equal(await p.textContent('#equation'), '1.5³ = 3.375');
});

test('vertical gesture on the expanded slider keeps a handwritten annotation', async (t) => {
  const p = await home(t, phone);
  const swipe = await touchscreen(p);
  await p.tap('#expand');
  await p.tap('#mark-toggle');
  const plot = await p.locator('#plot').boundingBox();
  await swipe(plot.x + 50, plot.y + 60, 100, 30);
  const ink = p.locator('#mark-layer path');
  const path = await ink.getAttribute('d');
  assert.match(path, /L/);
  const { left, y } = await track(p);
  await swipe(left, y, 0, -150);
  assert.equal(await p.inputValue('#limit'), '2');
  assert.equal(await ink.count(), 1);
  assert.equal(await ink.getAttribute('d'), path);
  await p.tap('#mark-undo');
  assert.equal(await ink.count(), 0);
});

test('scrolling the slider keeps the lesson playing', async (t) => {
  const p = await home(t, { ...phone, reducedMotion: 'no-preference' });
  const swipe = await touchscreen(p);
  await p.clock.runFor(260);
  const { middle, y } = await track(p);
  await swipe(middle, y, 0, -140);
  assert.equal(await p.innerText('#play span'), '暂停');
});

test('a deliberate tap during playback takes over', async (t) => {
  const p = await home(t, { ...phone, reducedMotion: 'no-preference' });
  const swipe = await touchscreen(p);
  await p.clock.runFor(900);
  const slider = await track(p);
  await swipe(slider.middle, slider.y, 0, 0);
  await p.clock.runFor(4000);
  assert.equal(await p.inputValue('#limit'), '1.5');
  assert.equal(await p.textContent('#equation'), '1.5³ = 3.375');
  assert.equal(await p.innerText('#play span'), '重播');
});

// Start each gesture on a settled page. Momentum from a previous fling can
// consume a subsequent pointer-down, especially on a slower CI compositor.
async function showTools(t) {
  const p = await home(t, { ...phone, reducedMotion: 'no-preference' });
  await p.locator('#demo-labs .demo-stage').evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await p.locator('#demo-labs[data-playback="waiting"]').waitFor();
  return p;
}

test('dragging a tool slider by touch holds the chosen value until explicit play', async (t) => {
  const p = await showTools(t);
  const swipe = await touchscreen(p);
  const { x, y, width, height } = await p.locator('#home-fourier').boundingBox();
  const track = width - 19;
  const start = x + 9.5 + (track * (3 - 1)) / (15 - 1);
  await swipe(start, y + height / 2, (track * 8) / 14, 0);
  assert.equal(await p.inputValue('#home-fourier'), '11');
  await p.clock.runFor(18000);
  assert.equal(await p.inputValue('#home-fourier'), '11');
  assert.equal(await p.getAttribute('#demo-labs', 'data-playback'), 'paused');
});

for (const gesture of ['scroll', 'two fingers on the slider', 'zoom on the plot']) {
  test(`${gesture} preserves explicit playback and the current parameter`, async (t) => {
    const p = await showTools(t);
    await p.tap('#demo-labs .demo-play');
    await p.clock.runFor(1000);
    const terms = await p.inputValue('#home-fourier');
    const swipe = await touchscreen(p);
    const before = await p.evaluate(() => scrollY);
    const target = gesture === 'zoom on the plot' ? '#home-panel-fourier .home-grid' : '#home-fourier';
    const { x, y, width, height } = await p.locator(target).boundingBox();
    const pinch = gesture !== 'scroll';
    await swipe(x + width / 2, y + height / 2, pinch ? 60 : 0, pinch ? 0 : -96, pinch);
    // Chromium handles gestures on native ranges itself. Page zoom is tested on the plot.
    if (gesture === 'zoom on the plot') await p.waitForFunction(() => visualViewport.scale > 1);
    if (gesture === 'scroll') await p.waitForFunction((start) => scrollY > start, before);
    assert.equal(await p.inputValue('#home-fourier'), terms);
    assert.equal(await p.getAttribute('#demo-labs', 'data-playback'), 'playing');
    await p.clock.runFor(1500);
    assert.ok(+(await p.inputValue('#home-fourier')) > +terms);
  });
}
