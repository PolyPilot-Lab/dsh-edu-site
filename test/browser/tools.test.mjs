import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home, mount } from './home.mjs';

const motion = { reducedMotion: 'no-preference' };
const tools = ['labs', 'voice', 'branch', 'scratch', 'source'];
const state = (page, id, value) =>
  page.locator(`#demo-${id}[data-playback="${value}"]`).waitFor({ state: 'attached' });

async function show(page, id, status = 'waiting') {
  await page.locator(`#demo-${id} .demo-stage`).evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await state(page, id, status);
}

test('five independent stages appear in reading order on wide and narrow screens', async (t) => {
  for (const width of [1280, 768, 390, 320]) {
    const p = await home(t, { width });
    assert.equal(await p.locator('#tools .demo-stage:visible').count(), tools.length);
    let bottom = 0;
    for (const id of tools) {
      const box = await p.locator(`#demo-${id} .demo-stage`).boundingBox();
      assert.ok(box.y >= bottom && box.x >= 0 && box.x + box.width <= width, `${id} at ${width}px`);
      bottom = box.y + box.height;
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  }
});

test('only the visible example plays after a dwell and offscreen time never advances it', async (t) => {
  const p = await home(t, motion);
  await p.clock.runFor(4500);
  assert.equal(await p.inputValue('#home-fourier'), '3');
  await show(p, 'labs');
  await p.clock.runFor(1100);
  assert.equal(await p.inputValue('#home-fourier'), '3');
  await p.clock.runFor(1500);
  await state(p, 'labs', 'playing');
  const terms = await p.inputValue('#home-fourier');
  assert.ok(+terms > 3);
  assert.equal(await p.inputValue('#home-voice-step'), '1');
  await p.evaluate(() => scrollTo(0, 0));
  await state(p, 'labs', 'offscreen');
  await p.clock.runFor(15000);
  await show(p, 'labs');
  assert.equal(await p.inputValue('#home-fourier'), terms);
  await p.clock.runFor(4400);
  assert.ok(+(await p.inputValue('#home-fourier')) > +terms);
});

test('scrolling to each tool animates its own example without scrolling, changing focus or flipping pages', async (t) => {
  const p = await home(t, { ...motion, width: 390, height: 844 });
  const position = () => p.evaluate(() => [
    scrollY, document.getElementById('records').offsetTop, location.href, document.activeElement.tagName,
  ]);
  for (const [id, slider] of [
    ['labs', '#home-fourier'],
    ['voice', '#home-voice-step'],
    ['branch', '#home-incidence'],
    ['scratch', '#home-scratch-split'],
    ['source', '#home-reference'],
  ]) {
    await show(p, id);
    const start = await position();
    const initial = await p.inputValue(slider);
    await p.clock.runFor(5500);
    await state(p, id, 'playing');
    assert.notEqual(await p.inputValue(slider), initial);
    assert.deepEqual(await position(), start);
    assert.equal(await p.locator('#tools [data-playback="playing"]').count(), 1);
  }
});

test('dragging holds one experiment across idle time, tab changes and scrolling until explicit play', async (t) => {
  const p = await home(t, motion);
  await show(p, 'labs');
  await p.clock.runFor(3700);
  const box = await p.locator('#home-fourier').boundingBox();
  await p.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await p.mouse.up();
  await state(p, 'labs', 'paused');
  assert.equal(await p.inputValue('#home-fourier'), '8');
  await p.clock.runFor(19000);
  assert.equal(await p.inputValue('#home-fourier'), '8');
  await p.click('#home-tab-bayes');
  await p.clock.runFor(4500);
  assert.ok(+(await p.inputValue('#home-bayes')) > 1);
  await p.clock.runFor(13000);
  assert.equal(await p.getAttribute('#home-tab-bayes', 'aria-selected'), 'true');
  await p.click('#home-tab-fourier');
  await show(p, 'scratch');
  await state(p, 'labs', 'offscreen');
  await show(p, 'labs', 'paused');
  await p.clock.runFor(5500);
  assert.equal(await p.inputValue('#home-fourier'), '8');
  await p.click('#demo-labs .demo-play');
  await p.clock.runFor(1700);
  await p.click('#demo-labs .demo-play');
  const resumed = await p.inputValue('#home-fourier');
  assert.ok(+resumed > 8);
  await p.clock.runFor(20000);
  assert.equal(await p.inputValue('#home-fourier'), resumed);
});

test('source playback loops in place without revealing the solution, opening it pauses', async (t) => {
  const p = await home(t, motion);
  await show(p, 'source');
  await p.clock.runFor(13500);
  assert.equal(await p.textContent('#lecture-step'), '4 / 4');
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), false);
  await p.clock.runFor(4000);
  assert.equal(await p.textContent('#lecture-step'), '1 / 4');
  await p.click('#demo-source summary');
  await p.clock.runFor(18000);
  await state(p, 'source', 'paused');
  assert.equal(await p.textContent('#lecture-step'), '1 / 4');
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), true);
});

test('all five tools and three experiments can be explored by keyboard with motion reduced', async (t) => {
  const p = await home(t);
  await show(p, 'labs', 'paused');
  await p.press('#home-tab-fourier', 'ArrowRight');
  assert.equal(await p.textContent('#home-posterior'), '16.1%');
  await p.press('#home-bayes', 'End');
  assert.equal(await p.textContent('#home-posterior'), '95.0%');
  await p.press('#home-tab-bayes', 'ArrowRight');
  await p.press('#home-matrix', 'End');
  assert.match(await p.textContent('#home-matrix-note'), /秩为 2.*x = 7 − 2t，y = t − 1/);
  await p.press('#home-voice-step', 'End');
  assert.equal(await p.locator('#demo-voice [data-pending]').count(), 0);
  await p.press('#home-incidence', 'Home');
  assert.equal(await p.textContent('#water-angle'), '0.0°');
  await p.press('#home-scratch-split', 'End');
  assert.match(await p.innerText('#demo-scratch .diagnosis'), /甲产 24，乙就该产 42/);
  await p.press('#home-reference', 'ArrowRight');
  assert.equal(await p.textContent('#demo-source mark.lit'), 'non-grazing transit');
  await p.press('#choose-labs', 'Enter');
  assert.ok(p.url().endsWith('#demo-labs'));
  await state(p, 'labs', 'paused');
  assert.equal(await p.inputValue('#home-matrix'), '6');
  await p.click('[data-demo-source]');
  assert.ok(p.url().endsWith('#demo-source'));
  await state(p, 'source', 'paused');
  assert.equal(await p.inputValue('#home-reference'), '2');
});

test('without JavaScript the directory, five examples and full-tool links remain available', async (t) => {
  const p = await home(t, { javaScriptEnabled: false });
  for (const id of tools) {
    assert.equal(await p.getAttribute('#choose-' + id, 'href'), '#demo-' + id);
    assert.ok(await p.isVisible(`#demo-${id} .demo-panel`));
    const href = new URL('tools/#' + id, p.url());
    assert.ok(await p.isVisible(`#demo-${id} a[href="${href.pathname}${href.hash}"]`));
  }
  assert.equal(await p.locator('.demo-play:visible').count(), 0);
  assert.equal(await p.isVisible('#home-fourier'), false);
});

test('reduced motion interrupts autoplay and low-power devices can still play one pass on demand', async (t) => {
  const p = await home(t, motion);
  await show(p, 'labs');
  await p.clock.runFor(4100);
  await state(p, 'labs', 'playing');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await state(p, 'labs', 'paused');
  const chosen = await p.inputValue('#home-fourier');
  await p.clock.runFor(12000);
  assert.equal(await p.inputValue('#home-fourier'), chosen);

  const low = await home(t, { ...motion, delayed: true });
  await low.evaluate(() => (document.documentElement.dataset.motionTier = '1'));
  await mount(low);
  await show(low, 'labs', 'paused');
  await low.clock.runFor(6000);
  assert.equal(await low.inputValue('#home-fourier'), '3');
  await low.click('#demo-labs .demo-play');
  await low.clock.runFor(16500);
  assert.equal(await low.inputValue('#home-fourier'), '15');
  await state(low, 'labs', 'paused');
});

test('the lab alone rotates its experiments after a reading pause without shifting later tools', async (t) => {
  const p = await home(t, { ...motion, width: 390, height: 844 });
  await show(p, 'labs');
  const position = () => p.evaluate(() => [
    scrollY, document.getElementById('demo-voice').getBoundingClientRect().top, location.href,
  ]);
  const start = await position();
  await p.clock.runFor(12500);
  assert.equal(await p.inputValue('#home-fourier'), '15');
  assert.equal(await p.getAttribute('#home-tab-fourier', 'aria-selected'), 'true');
  for (const [lab, ms] of [['bayes', 3500], ['matrix', 13500], ['fourier', 15500]]) {
    await p.clock.runFor(ms);
    assert.equal(await p.getAttribute('#home-tab-' + lab, 'aria-selected'), 'true');
    assert.deepEqual(await position(), start);
  }
  assert.equal(await p.inputValue('#home-voice-step'), '1');
});

test('leaving during the reading pause cancels the pending experiment change', async (t) => {
  const p = await home(t, motion);
  await show(p, 'labs');
  await p.clock.runFor(12500);
  await p.evaluate(() => scrollTo(0, 0));
  await state(p, 'labs', 'offscreen');
  await p.clock.runFor(30000);
  await show(p, 'labs');
  await p.clock.runFor(2800);
  assert.equal(await p.getAttribute('#home-tab-fourier', 'aria-selected'), 'true');
  await p.clock.runFor(1000);
  assert.equal(await p.getAttribute('#home-tab-bayes', 'aria-selected'), 'true');
});

test('holding a later lesson preserves its step while other tools continue to play', async (t) => {
  const p = await home(t, motion);
  await show(p, 'voice');
  await p.clock.runFor(14000);
  assert.equal(await p.inputValue('#home-voice-step'), '5');
  await p.click('#home-voice-step');
  await state(p, 'voice', 'paused');
  assert.equal(await p.inputValue('#home-voice-step'), '3');
  await show(p, 'scratch');
  await p.clock.runFor(6500);
  await state(p, 'scratch', 'playing');
  assert.ok(+(await p.inputValue('#home-scratch-split')) > 0);
  await show(p, 'voice', 'paused');
  await p.clock.runFor(16000);
  assert.equal(await p.inputValue('#home-voice-step'), '3');
});

test('keyboard control at a range limit cancels autoplay even without an input event', async (t) => {
  const p = await home(t, motion);
  await show(p, 'voice');
  await p.press('#home-voice-step', 'Home');
  await state(p, 'voice', 'paused');
  await p.clock.runFor(8000);
  assert.equal(await p.inputValue('#home-voice-step'), '1');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'home-voice-step');
});

test('replay works on the first click when only the toolbar is in view', async (t) => {
  const p = await home(t, motion);
  await show(p, 'labs');
  await p.clock.runFor(12500);
  await p.locator('#demo-labs .demo-stage').evaluate((stage) => {
    scrollBy(0, stage.getBoundingClientRect().top - innerHeight + 120);
  });
  await state(p, 'labs', 'offscreen');
  await p.click('#demo-labs .demo-play');
  await p.clock.runFor(1100);
  await state(p, 'labs', 'playing');
  assert.ok(+(await p.inputValue('#home-fourier')) < 5);
});

test('the chosen example plays alone in a tall viewport and waits while a dialog is open', async (t) => {
  const p = await home(t, { ...motion, width: 1280, height: 1540 });
  await p.click('#choose-voice');
  await state(p, 'voice', 'waiting');
  await p.clock.runFor(5000);
  assert.equal(await p.locator('#tools [data-playback="playing"]').count(), 1);
  assert.ok(+(await p.inputValue('#home-voice-step')) > 1);
  assert.equal(await p.inputValue('#home-incidence'), '20');
  const step = await p.inputValue('#home-voice-step');
  await p.evaluate(() => document.getElementById('original').showModal());
  await state(p, 'voice', 'offscreen');
  await p.clock.runFor(12000);
  assert.equal(await p.inputValue('#home-voice-step'), step);
  await p.keyboard.press('Escape');
  await state(p, 'voice', 'waiting');
  await p.clock.runFor(5000);
  assert.ok(+(await p.inputValue('#home-voice-step')) > +step);
});
