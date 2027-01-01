import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home, mount } from './home.mjs';

const motion = { reducedMotion: 'no-preference' };
const state = (page, value) =>
  page.locator(`#tools[data-playback="${value}"]`).waitFor({ state: 'attached' });
const currentTool = (p) => p.locator('.demo-picker [aria-selected="true"]').getAttribute('data-demo');
const autoTurn = (p) => p.getAttribute('#demo-auto', 'aria-checked');

async function show(page, status = 'waiting') {
  await page.evaluate(() => document.getElementById('demo-stage').scrollIntoView({ block: 'center' }));
  await state(page, status);
}

test('only the visible example plays after a dwell and offscreen time never advances it', async (t) => {
  const p = await home(t, motion);
  await p.clock.runFor(4500);
  assert.equal(await p.inputValue('#home-fourier'), '3');
  await show(p);
  await p.clock.runFor(2700);
  assert.equal(await p.inputValue('#home-fourier'), '3');
  await p.clock.runFor(1500);
  await state(p, 'playing');
  const terms = await p.inputValue('#home-fourier');
  assert.ok(+terms > 3);
  assert.equal(await p.inputValue('#home-voice-step'), '1');
  await p.evaluate(() => scrollTo(0, 0));
  await state(p, 'offscreen');
  await p.clock.runFor(15000);
  await show(p);
  assert.equal(await p.inputValue('#home-fourier'), terms);
  await p.clock.runFor(4400);
  assert.ok(+(await p.inputValue('#home-fourier')) > +terms);
});

test('dragging holds one experiment across idle time, tab changes and scrolling until explicit play', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(3700);
  const box = await p.locator('#home-fourier').boundingBox();
  await p.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await p.mouse.up();
  await state(p, 'paused');
  assert.equal(await p.inputValue('#home-fourier'), '8');
  assert.equal(await autoTurn(p), 'false');
  await p.clock.runFor(19000);
  assert.equal(await currentTool(p), 'labs');
  assert.equal(await p.inputValue('#home-fourier'), '8');
  await p.click('#home-tab-bayes');
  await p.clock.runFor(4500);
  assert.ok(+(await p.inputValue('#home-bayes')) > 1);
  await p.click('#choose-voice');
  await p.click('#choose-labs');
  await p.click('#home-tab-fourier');
  await p.evaluate(() => scrollTo(0, 0));
  await state(p, 'offscreen');
  await show(p, 'paused');
  await p.clock.runFor(5500);
  assert.equal(await p.inputValue('#home-fourier'), '8');
  await p.click('#demo-play');
  await p.clock.runFor(1700);
  await p.click('#demo-play');
  const resumed = await p.inputValue('#home-fourier');
  assert.ok(+resumed > 8);
  await p.clock.runFor(20000);
  assert.equal(await p.inputValue('#home-fourier'), resumed);
});

test('source playback loops in place without revealing the solution, opening it pauses', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.click('#choose-source');
  await p.clock.runFor(15000);
  assert.equal(await p.textContent('#lecture-step'), '4 / 4');
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), false);
  await p.clock.runFor(5300);
  assert.equal(await p.textContent('#lecture-step'), '1 / 4');
  await p.click('#demo-source summary');
  await p.clock.runFor(18000);
  await state(p, 'paused');
  assert.equal(await p.textContent('#lecture-step'), '1 / 4');
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), true);
});

test('all five tools and three experiments can be explored by keyboard with motion reduced', async (t) => {
  const p = await home(t);
  await show(p, 'paused');
  await p.press('#home-tab-fourier', 'ArrowRight');
  assert.equal(await p.textContent('#home-posterior'), '16.1%');
  await p.press('#home-bayes', 'End');
  assert.equal(await p.textContent('#home-posterior'), '95.0%');
  await p.press('#home-tab-bayes', 'ArrowRight');
  await p.press('#home-matrix', 'End');
  assert.match(await p.textContent('#home-matrix-note'), /x = 1，y = 2，z = 3/);
  await p.press('#choose-labs', 'ArrowDown');
  await p.press('#home-voice-step', 'End');
  assert.equal(await p.locator('#demo-voice [data-pending]').count(), 0);
  await p.press('#choose-voice', 'ArrowDown');
  await p.press('#home-delta', 'Home');
  assert.equal(await p.textContent('#query-rate'), '3.0301');
  await p.press('#choose-branch', 'ArrowDown');
  await p.press('#home-scratch-split', 'End');
  assert.match(await p.innerText('#demo-scratch .diagnosis'), /÷ \(−2\) = 1/);
  await p.press('#choose-scratch', 'End');
  await p.press('#home-reference', 'ArrowRight');
  assert.equal(await p.textContent('#demo-source mark.lit'), 'dv');
  await p.press('#choose-source', 'Home');
  assert.equal(await p.inputValue('#home-matrix'), '6');
  await p.click('[data-demo-source]');
  assert.ok(await p.isVisible('#home-reference'));
  assert.equal(await p.inputValue('#home-reference'), '2');
  await p.click('#choose-scratch');
  await p.click('[data-demo-source]');
  assert.ok(await p.isVisible('#home-reference'));
});

test('without JavaScript the tool links still lead to the complete examples', async (t) => {
  const p = await home(t, { javaScriptEnabled: false });
  for (const id of ['labs', 'voice', 'branch', 'scratch', 'source']) {
    const href = await p.getAttribute('#choose-' + id, 'href');
    assert.equal(href, new URL('tools/#' + id, p.url()).pathname + '#' + id);
  }
  assert.equal(await p.isVisible('#demo-play'), false);
  assert.equal(await p.isVisible('#demo-auto'), false);
  assert.equal(await p.isVisible('#home-fourier'), false);
});

test('reduced motion interrupts autoplay and low-power devices can still play one pass on demand', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(4100);
  await state(p, 'playing');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await state(p, 'paused');
  assert.equal(await p.isVisible('#demo-auto'), false);
  const chosen = await p.inputValue('#home-fourier');
  await p.clock.runFor(12000);
  assert.equal(await p.inputValue('#home-fourier'), chosen);

  const low = await home(t, { ...motion, delayed: true });
  await low.evaluate(() => (document.documentElement.dataset.motionTier = '1'));
  await mount(low);
  await show(low, 'paused');
  assert.equal(await low.isVisible('#demo-auto'), false);
  await low.clock.runFor(6000);
  assert.equal(await low.inputValue('#home-fourier'), '3');
  await low.click('#demo-play');
  await low.clock.runFor(16500);
  assert.equal(await low.inputValue('#home-fourier'), '15');
  await state(low, 'paused');
});

test('idle paging shows each tool, waits on the result and varies the experiment each lap', async (t) => {
  const p = await home(t, { ...motion, width: 390, height: 844 });
  await show(p);
  const position = () =>
    p.evaluate(() => [
      scrollY,
      document.querySelector('#records').offsetTop,
      document.querySelector('#demo-stage').offsetHeight,
      location.href,
      document.activeElement.tagName,
    ]);
  const start = await position();
  assert.equal(await autoTurn(p), 'true');
  await p.clock.runFor(13000);
  assert.equal(await p.inputValue('#home-fourier'), '15');
  assert.equal(await p.textContent('#demo-state'), '下一页 · 逐句板书');
  await p.clock.runFor(1800);
  assert.equal(await currentTool(p), 'labs');
  await p.clock.runFor(1100);
  // The first experiment starts at three terms. Later laps start from the beginning.
  for (const [lab, duration] of [
    ['bayes', 10000],
    ['matrix', 12000],
    ['fourier', 11000],
  ]) {
    for (const [name, ms] of [
      ['voice', 12000],
      ['branch', 9300],
      ['scratch', 10000],
      ['source', 11500],
    ]) {
      assert.equal(await currentTool(p), name);
      assert.deepEqual(await position(), start);
      await p.clock.runFor(ms);
      assert.equal(await currentTool(p), name);
      assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), false);
      await p.clock.runFor(3000);
    }
    assert.equal(await currentTool(p), 'labs');
    assert.equal(await p.getAttribute('#home-tab-' + lab, 'aria-selected'), 'true');
    assert.deepEqual(await position(), start);
    await p.clock.runFor(duration + 3000);
  }
});

test('the reading pause can be pinned, and automatic paging is explicitly reversible', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(13000);
  assert.equal(await p.innerText('#demo-play'), '留在本页');
  await p.click('#demo-play');
  await p.clock.runFor(24000);
  assert.equal(await currentTool(p), 'labs');
  assert.equal(await p.inputValue('#home-fourier'), '15');
  assert.equal(await autoTurn(p), 'false');
  await p.click('#demo-auto');
  await p.clock.runFor(3500);
  assert.equal(await currentTool(p), 'voice');
  await p.click('#demo-auto');
  await p.clock.runFor(19000);
  assert.equal(await currentTool(p), 'voice');
  await p.press('#home-voice-step', 'Home');
  await p.clock.runFor(18000);
  assert.equal(await p.inputValue('#home-voice-step'), '1');
});

test('leaving during the reading pause cancels the pending turn and restores reading time', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(14000);
  await p.evaluate(() => scrollTo(0, 0));
  await state(p, 'offscreen');
  await p.clock.runFor(30000);
  await show(p);
  await p.clock.runFor(2300);
  assert.equal(await currentTool(p), 'labs');
  await p.clock.runFor(1100);
  assert.equal(await currentTool(p), 'voice');
});

test('keyboard navigation and direct links keep the chosen tool instead of moving focus', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(13000);
  await p.press('#choose-labs', 'ArrowDown');
  await p.clock.runFor(25000);
  assert.equal(await currentTool(p), 'voice');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'choose-voice');
  assert.equal(await autoTurn(p), 'false');
  await p.click('#demo-auto');
  await p.click('[data-demo-source]');
  await p.clock.runFor(23000);
  assert.equal(await currentTool(p), 'source');
  assert.equal(await autoTurn(p), 'false');
  assert.ok(p.url().endsWith('#demo-source'));
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), false);
});

test('adjusting a later page cancels its imminent turn and preserves the chosen step', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(28500);
  assert.equal(await currentTool(p), 'voice');
  assert.equal(await p.textContent('#demo-state'), '下一页 · 分支追问');
  await p.click('#home-voice-step');
  await p.clock.runFor(30000);
  assert.equal(await currentTool(p), 'voice');
  assert.equal(await autoTurn(p), 'false');
  assert.equal(await p.inputValue('#home-voice-step'), '3');
  await p.click('#choose-scratch');
  await p.click('#choose-voice');
  await p.clock.runFor(16000);
  assert.equal(await p.inputValue('#home-voice-step'), '3');
});

test('the turning page stays within the viewport throughout its entrance', async (t) => {
  const p = await home(t, motion);
  await show(p);
  // Sample the animation timeline directly, independently of the CI machine's frame rate.
  await p.evaluate(() => {
    const panel = document.querySelector('#demo-voice');
    new MutationObserver(() => {
      if (!panel.hidden) panel.getAnimations().forEach((animation) => animation.pause());
    }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  });
  await p.clock.runFor(15800);
  assert.equal(await currentTool(p), 'voice');
  const overflow = await p.locator('#demo-voice').evaluate((panel) => {
    const [turn] = panel.getAnimations();
    const end = turn.effect.getComputedTiming().endTime;
    return Array.from({ length: 11 }, (_, i) => {
      turn.currentTime = (end * i) / 10;
      const rect = panel.getBoundingClientRect();
      return Math.max(
        0,
        -rect.left,
        rect.right - innerWidth,
        document.documentElement.scrollWidth - innerWidth,
      );
    });
  });
  assert.equal(Math.max(...overflow), 0);
});

test('replay works on the first click when only the toolbar is in view', async (t) => {
  const p = await home(t, motion);
  await show(p);
  await p.clock.runFor(13000);
  assert.equal(await p.innerText('#demo-play'), '留在本页');
  await p.evaluate(() => {
    const stage = document.getElementById('demo-stage').getBoundingClientRect();
    scrollBy(0, stage.top - innerHeight + 120);
  });
  await state(p, 'offscreen');
  assert.equal(await p.innerText('#demo-play'), '重播演示');
  await p.click('#demo-play');
  await p.clock.runFor(1100);
  assert.equal(await p.getAttribute('#tools', 'data-playback'), 'playing');
  assert.ok(+(await p.inputValue('#home-fourier')) < 5);
});
