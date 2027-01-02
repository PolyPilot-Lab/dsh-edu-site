import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

const motion = { reducedMotion: 'no-preference' };

// Exercise native document scrolling with the autoplay clock stopped. No
// synthetic range events or dependence on a particular viewport height.
async function seek(page, id, fraction) {
  return page.locator('#demo-' + id).evaluate(async (row, fraction) => {
    const frame = row.querySelector('.demo-frame');
    const inset = parseFloat(getComputedStyle(frame).top);
    const travel = row.offsetHeight - frame.offsetHeight;
    if (!Number.isFinite(inset) || travel <= 0) throw new Error('Missing scroll track for ' + row.id);
    const start = scrollY + row.getBoundingClientRect().top - inset;
    const target = Math.round(start + travel * fraction);
    if (scrollY !== target) {
      const scrolled = new Promise((resolve) => document.addEventListener('scroll', () => resolve(), { once: true }));
      scrollTo({ top: target, behavior: 'instant' });
      if (Math.abs(scrollY - target) > 1) throw new Error('Cannot reach ' + row.id);
      await scrolled;
    }
    return frame.getBoundingClientRect().top;
  }, fraction);
}

for (const [width, height] of [[1280, 800], [390, 844]]) {
  test(`scrolling forward and back drives seven live examples at ${width}px`, async (t) => {
    const page = await home(t, { ...motion, width, height });
    for (const [id, slider] of [
      ['labs', 'fourier'], ['labs', 'bayes'], ['labs', 'matrix'], ['voice', 'voice-step'],
      ['branch', 'incidence'], ['scratch', 'scratch-split'], ['source', 'reference'],
    ]) {
      await seek(page, id, 0);
      if (id === 'labs' && slider !== 'fourier') await page.click('#home-tab-' + slider);
      const read = () => page.inputValue('#home-' + slider);
      const y = await seek(page, id, 0.06);
      const before = await read();
      const cue = page.locator('#demo-' + id + ' .tutor-line');
      const opening = await cue.innerText();
      const end = await seek(page, id, 0.94);
      assert.ok(Math.abs(end - y) < 2, slider + ' stage should stay pinned');
      assert.notEqual(await read(), before, slider);
      assert.notEqual(await cue.innerText(), opening, slider);
      await seek(page, id, 0.06);
      assert.equal(await read(), before, slider);
      assert.equal(await cue.innerText(), opening, slider);
    }
    assert.equal(await page.locator('#demo-source details').evaluate((el) => el.open), false);
  });
}

test('scroll picks up the running lesson, then yields to keyboard input and pause', async (t) => {
  const page = await home(t, motion);
  const read = () => page.inputValue('#home-fourier');
  await seek(page, 'labs', 0);
  await seek(page, 'labs', 0.2);
  const entry = await read();
  await page.clock.runFor(4700);
  const playing = await read();
  assert.ok(+playing > +entry);
  await seek(page, 'labs', 0.22);
  assert.ok(Math.abs(Number(await read()) - +playing) <= 1);
  await seek(page, 'labs', 0.85);
  assert.ok(Number(await read()) > +playing);
  await page.press('#home-fourier', 'Home');
  await seek(page, 'labs', 0.1);
  await seek(page, 'labs', 0.9);
  await page.clock.runFor(4000);
  assert.equal(await read(), '1');
  await page.click('#demo-labs .demo-play');
  await page.clock.runFor(2300);
  await page.click('#demo-labs .demo-play');
  const paused = await read();
  await seek(page, 'labs', 0.02);
  await page.clock.runFor(4000);
  assert.equal(await read(), paused);
});

test('an open dialog prevents both scrolling and the idle timer from seeking', async (t) => {
  const page = await home(t, motion);
  await seek(page, 'voice', 0);
  await seek(page, 'voice', 0.4);
  const step = await page.inputValue('#home-voice-step');
  await page.evaluate(() => document.getElementById('original').showModal());
  await seek(page, 'voice', 0.95);
  await page.clock.runFor(6500);
  assert.equal(await page.inputValue('#home-voice-step'), step);
  await page.keyboard.press('Escape');
  await page.clock.runFor(4700);
  assert.ok(Number(await page.inputValue('#home-voice-step')) > +step);
});

test('manual reading removes the extra scroll distance and leaves the experiments usable', async (t) => {
  const page = await home(t, { ...motion, width: 390, height: 844 });
  const control = page.getByRole('switch', { name: '滚动与自动演示' });
  const sticky = () => page.locator('.demo-frame').evaluateAll((frames) =>
    frames.filter((el) => getComputedStyle(el).position === 'sticky').length);
  const height = () => page.evaluate(() => document.body.scrollHeight);
  const initial = await height();
  assert.equal(await sticky(), 5);
  await control.press('Space');
  assert.equal(await control.getAttribute('aria-checked'), 'false');
  assert.equal(await sticky(), 0);
  assert.ok(await height() < initial - 1500);
  await page.click('#choose-voice');
  await page.clock.runFor(8000);
  assert.equal(await page.inputValue('#home-voice-step'), '1');
  await page.click('#demo-voice .demo-play');
  await page.clock.runFor(5500);
  assert.equal(await page.inputValue('#home-voice-step'), '3');
  await page.click('#demo-voice .chapter-links a:first-child');
  await control.press('Enter');
  assert.equal(await sticky(), 5);
  assert.equal(await height(), initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await sticky(), 0);
  assert.equal(await control.isVisible(), false);
});

test('on a short phone the sticky stage starts below the navigation', async (t) => {
  const page = await home(t, { ...motion, width: 320, height: 568 });
  const nav = await page.locator('#nav').boundingBox();
  for (const id of ['labs', 'voice', 'branch', 'scratch', 'source']) {
    await seek(page, id, 0.1);
    await seek(page, id, 0.7);
    const stage = await page.locator('#demo-' + id + ' .demo-stage').boundingBox();
    assert.ok(stage.y >= nav.height - 1, id);
    assert.ok(stage.y + stage.height <= 569, id);
  }
});

test('downward scroll holds the completed autoplay frame until the reader scrolls back', async (t) => {
  const page = await home(t, motion);
  const read = () => page.inputValue('#home-voice-step');
  await seek(page, 'voice', 0);
  await seek(page, 'voice', 0.25);
  await page.clock.runFor(11000);
  assert.equal(await read(), '5');
  assert.equal(await page.getAttribute('#demo-voice', 'data-playback'), 'waiting');
  await page.evaluate(() => new Promise((resolve) => {
    document.addEventListener('scroll', () => resolve(), { once: true });
    scrollBy({ top: 1, behavior: 'instant' });
  }));
  assert.equal(await read(), '5');
  await seek(page, 'voice', 0.8);
  assert.equal(await read(), '5');
  await seek(page, 'voice', 0.4);
  assert.equal(await read(), '3');
  await seek(page, 'voice', 0);
  assert.equal(await read(), '1');
});

test('the first scroll into an unplayed scene from below still reveals the later steps', async (t) => {
  const page = await home(t, motion);
  await seek(page, 'voice', 1);
  await seek(page, 'voice', 0.9);
  assert.equal(await page.inputValue('#home-voice-step'), '5');
  await seek(page, 'voice', 0.1);
  assert.equal(await page.inputValue('#home-voice-step'), '1');
});

test('first upward pass through optics reaches the critical angle before normal incidence', async (t) => {
  const page = await home(t, { ...motion, width: 390, height: 844 });
  const read = () => page.inputValue('#home-incidence');
  await seek(page, 'branch', 1);
  assert.equal(await read(), '20');
  await seek(page, 'branch', 0.9);
  assert.ok(Number(await read()) > 48.6, 'entering from below should show the larger angles');
  await seek(page, 'branch', 0.5);
  assert.equal(await read(), '48.6');
  assert.equal(await page.textContent('#water-angle'), '90.0°');
  await seek(page, 'branch', 0);
  assert.equal(await read(), '0');
  // Returning from another chapter after a full rewind must still allow reverse playback.
  await seek(page, 'scratch', 0.5);
  await seek(page, 'branch', 1);
  await seek(page, 'branch', 0.5);
  assert.equal(await read(), '48.6');
});

test('optics holds the grazing ray long enough to read, then continues', async (t) => {
  const page = await home(t, motion);
  const cue = page.locator('#demo-branch .tutor-line');
  await seek(page, 'branch', 0);
  await page.clock.runFor(5550);
  assert.equal(await page.inputValue('#home-incidence'), '48.6');
  assert.match(await cue.innerText(), /临界|界面/);
  await page.clock.runFor(2200);
  assert.equal(await page.inputValue('#home-incidence'), '48.6');
  assert.equal(await page.textContent('#water-angle'), '90.0°');
  assert.match(await cue.innerText(), /临界|界面/);
  await page.clock.runFor(1000);
  assert.ok(Number(await page.inputValue('#home-incidence')) > 48.6);
  assert.equal(await page.textContent('#water-angle'), '全反射');
  assert.equal(await page.getAttribute('#bent-ray', 'display'), 'none');
  assert.equal(await page.getAttribute('#reflected-ray', 'opacity'), '1');
});

test('pausing at the critical angle preserves the remaining reading time and manual changes resume in place', async (t) => {
  const page = await home(t, motion);
  const play = page.locator('#demo-branch .demo-play');
  const read = () => page.inputValue('#home-incidence');
  await seek(page, 'branch', 0);
  await page.clock.runFor(6800);
  assert.equal(await read(), '48.6');
  await play.click();
  await page.clock.runFor(4000);
  assert.equal(await read(), '48.6');
  await play.click();
  await page.clock.runFor(1900);
  assert.ok(Number(await read()) > 48.6);
  await page.press('#home-incidence', 'End');
  await page.press('#home-incidence', 'ArrowLeft');
  await page.clock.runFor(1500);
  assert.equal(await read(), '79.9');
  await play.click();
  assert.equal(await read(), '79.9');
  await page.clock.runFor(300);
  assert.equal(await read(), '80');
});

test('a Fourier adjustment in the film survives scrolling even when another lab was selected', async (t) => {
  const page = await home(t, motion);
  await seek(page, 'labs', 0.2);
  await page.click('#home-tab-bayes');
  await page.click('#watch-demo');
  await page.click('#demo-try');
  await page.press('#home-fourier', 'Home');
  await page.press('#home-fourier', 'ArrowRight');
  await page.keyboard.press('Escape');
  await page.locator('#home-panel-fourier #home-fourier').waitFor({ state: 'attached' });
  assert.equal(await page.getAttribute('#home-tab-bayes', 'aria-selected'), 'true');
  await seek(page, 'labs', 0.1);
  await page.click('#home-tab-fourier');
  assert.equal(await page.inputValue('#home-fourier'), '2');
  await seek(page, 'labs', 0.85);
  await page.clock.runFor(4000);
  assert.equal(await page.inputValue('#home-fourier'), '2');
});
