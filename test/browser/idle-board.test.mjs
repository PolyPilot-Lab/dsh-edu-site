import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home, mount } from './home.mjs';

const motion = { reducedMotion: 'no-preference' };
const bars = (page) => page.locator('#bars rect').count();

test('idle subdivisions preserve the completed solution and give it time to be read', async (t) => {
  const page = await home(t, motion);
  const solution = () =>
    page.evaluate(() =>
      ['#written', '#equation', '#pointer', '#underline', '.adjust'].map(
        (selector) => document.querySelector(selector).outerHTML,
      ),
    );
  await page.clock.runFor(11500); // 3.68 seconds to write, then 8 seconds to read.
  const finished = await solution();
  const question = await page.innerText('#cue');
  assert.equal(await bars(page), 0);
  await page.clock.runFor(500);
  assert.equal(await bars(page), 2);
  assert.match(await page.innerText('#cue'), /矩形/);
  assert.equal(await page.innerText('#play span'), '暂停');
  assert.match(await page.innerText('#explain'), /约 7.5，精确值 8/);
  for (const count of [4, 8, 16, 32]) {
    await page.clock.runFor(1500);
    assert.equal(await bars(page), count);
    assert.deepEqual(await solution(), finished);
    assert.equal(await page.inputValue('#limit'), '2');
  }
  await page.clock.runFor(2000);
  assert.match(await page.innerText('#explain'), /约 7.998，精确值 8/);
  await page.clock.runFor(1000);
  assert.equal(await bars(page), 0);
  assert.equal(await page.innerText('#cue'), question);
  assert.match(await page.innerText('#explain'), /增至 8/);
  await page.clock.runFor(8000);
  assert.equal(await bars(page), 2);
});

test('pausing a preview holds the drawing and continuing only finishes this pass', async (t) => {
  const page = await home(t, motion);
  await page.clock.runFor(13500);
  await page.click('#play');
  assert.equal(await page.innerText('#play span'), '继续');
  await page.clock.runFor(20000);
  assert.equal(await bars(page), 4);
  await page.click('#play');
  await page.clock.runFor(16000);
  assert.equal(await bars(page), 0);
  assert.equal(await page.innerText('#play span'), '重播');
  await page.click('#play');
  await page.clock.runFor(500);
  assert.equal(await page.getAttribute('#lesson', 'data-intro'), 'playing');
  await page.clock.runFor(13000);
  assert.equal(await bars(page), 0);
});

for (const method of ['keyboard', 'drag']) {
  test(`${method} takes permanent control of the bound during an idle preview`, async (t) => {
    const page = await home(t, motion);
    await page.clock.runFor(12000);
    assert.equal(await bars(page), 2);
    if (method === 'keyboard') await page.press('#limit', 'ArrowLeft');
    else {
      const { x, y } = await page.evaluate(() => {
        const point = new DOMPoint(488, 47).matrixTransform(document.querySelector('#plot').getScreenCTM());
        return { x: point.x, y: point.y };
      });
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 90, y + 30, { steps: 5 });
      await page.mouse.up();
    }
    const value = await page.inputValue('#limit');
    assert.notEqual(value, '2');
    assert.equal(await bars(page), 0);
    await page.clock.runFor(12000);
    assert.equal(await bars(page), 0);
    assert.equal(await page.inputValue('#limit'), value);
    assert.equal(await page.innerText('#play span'), '重播');
  });
}

for (const [open, close] of [
  ['#source-question', '#original button'],
  ['#expand', '#expand'],
  ['#try-it', '#back-board'],
]) {
  test(`${open} cancels idle playback even after returning to the board`, async (t) => {
    const page = await home(t, motion);
    await page.clock.runFor(5000);
    await page.click(open);
    await page.click(close);
    await page.clock.runFor(11000);
    assert.equal(await bars(page), 0);
  });
}

test('moving the plot out of view cancels a preview and restarts the reading delay', async (t) => {
  const page = await home(t, motion);
  await page.clock.runFor(12000);
  assert.equal(await bars(page), 2);
  const move = (top) =>
    page.evaluate(
      (top) =>
        new Promise((resolve) => {
          scrollTo({ top: top ? 0 : document.body.scrollHeight, behavior: 'instant' });
          const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting !== top) return;
            observer.disconnect();
            resolve();
          });
          observer.observe(document.querySelector('#plot'));
        }),
      top,
    );
  await move(false);
  assert.equal(await bars(page), 0);
  await page.clock.runFor(11000);
  assert.equal(await bars(page), 0);
  await move(true);
  await page.clock.runFor(7800);
  assert.equal(await bars(page), 0);
  await page.clock.runFor(400);
  assert.equal(await bars(page), 2);
});

test('activity resets the wait and neither a hidden page nor reduced motion keeps playing', async (t) => {
  const page = await home(t, motion);
  await page.clock.runFor(10000);
  await page.keyboard.press('Tab');
  await page.clock.runFor(7500);
  assert.equal(await bars(page), 0);
  await page.clock.runFor(1000);
  assert.equal(await bars(page), 2);
  const hide = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await page.clock.runFor(13000);
  assert.equal(await bars(page), 0);
  await hide(false);
  await page.clock.runFor(8500);
  assert.equal(await bars(page), 2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#bars rect').first().waitFor({ state: 'hidden' });
  await page.clock.runFor(12500);
  assert.equal(await bars(page), 0);
});

for (const reason of ['delayed script', 'low-end device', 'reduced motion']) {
  test(`${reason} leaves the solution still`, async (t) => {
    const page = await home(t, { ...motion, delayed: true });
    if (reason === 'delayed script') await page.clock.runFor(1500);
    if (reason === 'low-end device')
      await page.evaluate(() => (document.documentElement.dataset.motionTier = '1'));
    if (reason === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await mount(page);
    assert.equal(await page.innerText('#play span'), '重播');
    await page.clock.runFor(14500);
    assert.equal(await bars(page), 0);
    assert.equal(await page.textContent('#equation'), '2³ = 8');
  });
}
