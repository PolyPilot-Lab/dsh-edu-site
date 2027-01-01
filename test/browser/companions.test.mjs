import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { home } from './home.mjs';

test('the illustrations, credits and lesson copy survive disabled scripting', async (t) => {
  const p = await home(t, { javaScriptEnabled: false });
  assert.equal(await p.locator('#tools img[src*="/mingyue/"]:visible').count(), 3);
  assert.equal(await p.locator('.buddy-guide').isVisible(), false);
  assert.equal(await p.locator('.demo-buddy:disabled img:visible').count(), 5);
  assert.equal(await p.locator('.demo-hint:visible').count(), 5);
  assert.match(await p.innerText('footer a[href$="/mingyue/credits.txt"]'), /插画署名/);
  const credits = await readFile(new URL('../../dist/mingyue/credits.txt', import.meta.url), 'utf8');
  for (const name of ['上善无形', 'ZipZipPipe', 'DSH-Grind', 'CC BY-NC-SA 4.0']) {
    assert.ok(credits.includes(name), name);
  }
});

test('each companion changes only its own hint without shifting the exercises', async (t) => {
  for (const width of [320, 390, 1280]) {
    const p = await home(t, { width });
    const buttons = p.locator('.demo-row .demo-scene .demo-buddy');
    const hints = p.locator('.demo-row .demo-hint');
    const original = await hints.allInnerTexts();
    const layout = () => p.locator('.demo-stage, #records').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().top + scrollY),
    );
    assert.equal(await buttons.count(), 5);
    for (let i = 0; i < 5; i++) {
      const button = buttons.nth(i);
      await button.evaluate((node) => node.scrollIntoView({ block: 'center' }));
      const before = await layout();
      assert.equal(await button.getAttribute('aria-pressed'), 'false');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      const changed = await hints.allInnerTexts();
      assert.ok(changed[i].trim() && changed[i] !== original[i]);
      changed[i] = original[i];
      assert.deepEqual(changed, original);
      assert.deepEqual(await layout(), before, `hint ${i} at ${width}px`);
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'false');
      assert.deepEqual(await hints.allInnerTexts(), original);
      assert.deepEqual(await layout(), before);
    }
  }
});

test('requesting and dismissing a hint during playback keeps the current value paused', async (t) => {
  const p = await home(t, { reducedMotion: 'no-preference' });
  const row = p.locator('#demo-labs');
  await row.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await p.locator('#demo-labs[data-playback="waiting"]').waitFor();
  await p.clock.runFor(4800);
  assert.equal(await row.getAttribute('data-playback'), 'playing');
  const value = await p.inputValue('#home-fourier');
  assert.ok(+value > 3 && +value < 15);
  for (const pressed of ['true', 'false']) {
    await row.locator('.demo-buddy').click();
    await p.clock.runFor(18000);
    assert.equal(await row.locator('.demo-buddy').getAttribute('aria-pressed'), pressed);
    assert.equal(await row.getAttribute('data-playback'), 'paused');
    assert.equal(await p.inputValue('#home-fourier'), value);
    assert.equal(await p.getAttribute('#home-tab-fourier', 'aria-selected'), 'true');
  }
});

test('keyboard lab changes dismiss the previous experiment’s hint', async (t) => {
  const p = await home(t);
  const buddy = p.locator('#demo-labs .demo-buddy');
  await buddy.press('Enter');
  assert.equal(await buddy.getAttribute('aria-pressed'), 'true');
  const fourier = await p.innerText('#demo-labs .demo-hint');
  await p.press('#home-tab-fourier', 'ArrowRight');
  assert.equal(await p.getAttribute('#home-tab-bayes', 'aria-selected'), 'true');
  assert.equal(await buddy.getAttribute('aria-pressed'), 'false');
  assert.notEqual(await p.innerText('#demo-labs .demo-hint'), fourier);
  await buddy.press('Enter');
  assert.match(await p.innerText('#hint-labs'), /患病率/);
  await p.press('#home-tab-bayes', 'ArrowRight');
  await buddy.press('Space');
  assert.match(await p.innerText('#hint-labs'), /高亮的那一行/);
  await p.click('#demo-labs .demo-play');
  assert.equal(await buddy.getAttribute('aria-pressed'), 'false');
});

test('Pipi reacts to the active example, completion and a hint request', async (t) => {
  const p = await home(t, { reducedMotion: 'no-preference' });
  const row = p.locator('#demo-labs');
  const motion = (selector) => row.locator(selector).first().evaluate((node) =>
    getComputedStyle(node).animationName,
  );
  await row.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await p.locator('#demo-labs[data-playback="waiting"]').waitFor();
  await p.clock.runFor(1600);
  assert.equal(await motion('.buddy-eye'), 'buddy-blink');
  assert.equal(await motion('.buddy-body'), 'buddy-peek');
  await p.clock.runFor(10000);
  assert.equal(await motion('.buddy-body'), 'buddy-hop');
  assert.equal(await motion('.buddy-stars'), 'buddy-spark');
  await row.locator('.demo-buddy').click();
  assert.equal(await motion('.buddy-eye'), 'buddy-smile');
  assert.equal(await motion('.buddy-body'), 'buddy-nod');
  await p.locator('#demo-source').evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await p.locator('#demo-labs[data-playback="offscreen"]').waitFor();
  assert.equal(await row.getAttribute('data-finished'), null);
  assert.equal(await p.locator('.demo-tutor').first().evaluate((node) =>
    getComputedStyle(node).animationName,
  ), 'none');
});

test('a reduced-motion touch hint never reveals the source answer', async (t) => {
  const p = await home(t, { width: 390, hasTouch: true, reducedMotion: 'reduce' });
  const buddy = p.locator('#demo-source .demo-buddy');
  await buddy.tap();
  assert.equal(await buddy.getAttribute('aria-pressed'), 'true');
  assert.equal(await p.locator('#demo-source details').evaluate((node) => node.open), false);
  assert.equal(await buddy.evaluate((node) =>
    node.getAnimations({ subtree: true }).some((a) => a.effect.getComputedTiming().activeDuration > 1),
  ), false);
});
