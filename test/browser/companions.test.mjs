import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { home } from './home.mjs';

test('the illustrations, credits and lesson copy survive disabled scripting', async (t) => {
  const p = await home(t, { javaScriptEnabled: false });
  assert.equal(await p.locator('#practice img.study-pair:visible').count(), 1);
  assert.equal(await p.isVisible('#cue'), true);
  assert.equal(await p.isVisible('#pet'), false);
  const pairs = await p.locator('#tools .demo-row').evaluateAll((rows) =>
    rows.map((row) => [...row.querySelectorAll('.demo-scene img')].map((img) => img.src)),
  );
  assert.deepEqual(pairs.map((images) => images.length), [1, 1, 1, 1, 1]);
  assert.equal(new Set(pairs.flat()).size, 5);
  const scenes = p.locator('#tools .demo-scene img.demo-tutor[alt*="溟月"][alt*="皮皮"]:visible');
  assert.equal(await scenes.count(), 5);
  assert.ok(await scenes.evaluateAll((images) => images.every((img) => img.naturalWidth > 0)));
  assert.equal(await p.locator('.tutor-slate').isVisible(), false);
  assert.equal(await p.locator('.buddy-guide').isVisible(), false);
  assert.equal(await p.locator('.demo-buddy:disabled').count(), 5);
  assert.equal(await p.locator('.demo-buddy .buddy-bubble:visible').count(), 0);
  assert.equal(await p.locator('.demo-hint:visible').count(), 5);
  assert.match(await p.innerText('footer a[href$="/mingyue/credits.txt"]'), /插画署名/);
  const credits = await readFile(new URL('../../dist/mingyue/credits.txt', import.meta.url), 'utf8');
  for (const name of ['上善无形', 'ZipZipPipe', 'DSH-Grind', 'CC BY-NC-SA 4.0']) {
    assert.ok(credits.includes(name), name);
  }
});

test('the desk conversation follows the bound and switches speakers without moving the board', async (t) => {
  for (const width of [320, 390, 1280]) {
    const p = await home(t, { width });
    const top = () => p.locator('#board').evaluate((node) => node.getBoundingClientRect().top + scrollY);
    const before = await top();
    const opening = await p.innerText('#cue');
    const pet = await p.locator('#pet').boundingBox();
    assert.ok(pet.width >= 44 && pet.height >= 44);
    await p.press('#limit', 'Home');
    assert.notEqual(await p.innerText('#cue'), opening);
    await p.press('#limit', 'End');
    assert.equal(await p.innerText('#cue'), opening);
    await p.click('#pet');
    assert.equal(await p.getAttribute('#pet', 'aria-pressed'), 'true');
    assert.equal(await p.innerText('#whom'), '皮皮');
    const reply = await p.innerText('#cue');
    assert.ok(reply.trim() && reply !== opening);
    assert.equal(await top(), before, `Pipi at ${width}px`);
    await p.press('#pet', 'Enter');
    assert.equal(await p.getAttribute('#pet', 'aria-pressed'), 'false');
    assert.equal(await p.innerText('#whom'), '溟月');
    assert.equal(await p.innerText('#cue'), opening);
    assert.equal(await top(), before, `Mingyue at ${width}px`);
  }
});

test('lesson changes restore Mingyue and Pipi’s encouragement preserves an independent attempt', async (t) => {
  const p = await home(t);
  for (const action of ['#follow', '#try-it', '#back-board']) {
    await p.click('#pet');
    assert.equal(await p.innerText('#whom'), '皮皮');
    await p.click(action);
    assert.equal(await p.getAttribute('#pet', 'aria-pressed'), 'false', action);
    assert.equal(await p.innerText('#whom'), '溟月', action);
  }
  await p.click('#try-it');
  const feedback = await p.innerText('#attempt');
  await p.click('#pet');
  assert.equal(await p.innerText('#attempt'), feedback);
  await p.fill('#result', '27');
  await p.press('#result', 'Enter');
  assert.equal(await p.isVisible('#records.won'), true);
  const solved = await p.innerText('#cue');
  await p.click('#back-board');
  await p.click('#try-it');
  assert.equal(await p.innerText('#cue'), solved);
  await p.click('#another');
  assert.notEqual(await p.innerText('#cue'), solved);
});

test('Mingyue follows all seven sliders in both directions without shifting the lesson', async (t) => {
  const p = await home(t, { width: 320 });
  const lines = p.locator('.demo-row .tutor-line:visible');
  assert.equal(await lines.count(), 5);
  assert.ok(await lines.evaluateAll((nodes) => nodes.every((node) =>
    !['polite', 'assertive'].includes(node.closest('[aria-live]')?.getAttribute('aria-live')),
  )));
  const labStarts = new Set();
  for (const [id, slider] of [
    ['labs', 'fourier'], ['labs', 'bayes'], ['labs', 'matrix'], ['voice', 'voice-step'],
    ['branch', 'incidence'], ['scratch', 'scratch-split'], ['source', 'reference'],
  ]) {
    if (id === 'labs') await p.click('#home-tab-' + slider);
    const row = p.locator('#demo-' + id);
    const cue = row.locator('.tutor-line:visible');
    const top = () => row.locator('.demo-stage').evaluate((node) => node.getBoundingClientRect().top + scrollY);
    const initial = await top();
    await p.press('#home-' + slider, 'Home');
    const start = await cue.innerText();
    assert.ok(start.trim(), slider);
    if (id === 'labs') labStarts.add(start);
    await p.press('#home-' + slider, 'End');
    assert.notEqual(await cue.innerText(), start, slider);
    assert.equal(await top(), initial, slider);
    await p.press('#home-' + slider, 'Home');
    assert.equal(await cue.innerText(), start, slider);
    assert.equal(await top(), initial, slider);
  }
  assert.equal(labStarts.size, 3);
});

test('the slate mirrors the selected chart and restores it when switching experiments', async (t) => {
  const p = await home(t);
  const slate = p.locator('.tutor-slate');
  const wave = slate.locator('.slate-wave');
  const bar = slate.locator('.slate-positive');
  const dots = slate.locator('circle:visible');
  const start = await wave.getAttribute('d');
  await p.press('#home-fourier', 'End');
  assert.notEqual(await wave.getAttribute('d'), start);
  assert.equal(await wave.getAttribute('d'), await p.getAttribute('#home-wave', 'd'));
  await p.click('#home-tab-bayes');
  await p.press('#home-bayes', 'End');
  assert.equal(await wave.isVisible(), false);
  assert.equal(await bar.isVisible(), true);
  assert.equal(await bar.evaluate((rect) => rect.getBBox().width / rect.previousElementSibling.getBBox().width), 0.95);
  await p.click('#home-tab-matrix');
  await p.press('#home-matrix', 'End');
  assert.equal(await bar.isVisible(), false);
  assert.equal(await dots.count(), 12);
  assert.deepEqual(await dots.evaluateAll((nodes) => nodes.map((n) => n.classList.contains('zero'))),
    (await p.locator('.home-matrix span').allTextContents()).map((value) => value === '0'));
  await p.click('#home-tab-fourier');
  assert.equal(await dots.count(), 0);
  assert.equal(await wave.isVisible(), true);
  assert.equal(await wave.getAttribute('d'), await p.getAttribute('#home-wave', 'd'));
});

// The center of each eyelid should cover a dark pupil, with lighter fur at all four edges.
async function pupilContrast(eye) {
  const img = eye.closest('.demo-scene').querySelector('img.demo-tutor');
  await img.decode();
  const art = img.getBoundingClientRect();
  const lid = eye.getBoundingClientRect();
  const sx = img.naturalWidth / art.width;
  const sy = img.naturalHeight / art.height;
  const ctx = new OffscreenCanvas(21, 21).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, (lid.x - art.x) * sx, (lid.y - art.y) * sy, lid.width * sx, lid.height * sy, 0, 0, 21, 21);
  // Average small patches so a catchlight or a fraction of a CSS pixel won't decide the result.
  function light(x, y) {
    const pixels = ctx.getImageData(x, y, 3, 3).data;
    return pixels.reduce((sum, value, i) => i % 4 === 3 ? sum : sum + value, 0) / 27;
  }
  return Math.min(light(0, 9), light(18, 9), light(9, 0), light(9, 18)) - light(9, 9);
}

test('Pipi’s eyelids align with both eyes and the hint works on either side of the scene', async (t) => {
  for (const width of [320, 1280]) {
    const p = await home(t, { width });
    const scenes = p.locator('#tools .demo-scene');
    for (let i = 0; i < 5; i++) {
      const scene = scenes.nth(i);
      const button = scene.locator('.demo-buddy');
      const label = `scene ${i + 1} at ${width}px`;
      await scene.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const image = await scene.locator('img.demo-tutor').boundingBox();
      const box = await button.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, label);
      assert.equal(box.x + box.width / 2 > image.x + image.width / 2, i % 2 === 0, label);
      const eyes = await scene.locator('.buddy-eye').all();
      assert.equal(eyes.length, 2, label);
      const [left, right] = await Promise.all(eyes.map((eye) => eye.boundingBox()));
      assert.ok(left.x + left.width / 2 < right.x, `${label}, distinct eyes`);
      for (const [index, eye] of eyes.entries()) {
        const contrast = await eye.evaluate(pupilContrast);
        assert.ok(contrast > 40, `${label}, eye ${index + 1}, pupil contrast ${contrast}`);
        for (const [target, pressed] of [[eye, 'true'], [button.locator('.buddy-bubble'), 'false']]) {
          const point = await target.boundingBox();
          await p.mouse.click(point.x + point.width / 2, point.y + point.height / 2);
          assert.equal(await button.getAttribute('aria-pressed'), pressed, label);
        }
      }
    }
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
  const cue = row.locator('.tutor-line:visible');
  const pausedLine = await cue.innerText();
  for (const pressed of ['true', 'false']) {
    await row.locator('.demo-buddy').click();
    await p.clock.runFor(18000);
    assert.equal(await row.locator('.demo-buddy').getAttribute('aria-pressed'), pressed);
    assert.equal(await cue.isVisible(), pressed === 'false');
    assert.equal(await row.getAttribute('data-playback'), 'paused');
    assert.equal(await p.inputValue('#home-fourier'), value);
    assert.equal(await p.getAttribute('#home-tab-fourier', 'aria-selected'), 'true');
  }
  assert.equal(await cue.innerText(), pausedLine);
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
  assert.match(await p.innerText('#hint-labs'), /次品率/);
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
  const cue = row.locator('.tutor-line:visible');
  const opening = await cue.innerText();
  assert.equal(await motion('.buddy-eye'), 'buddy-blink');
  assert.equal(await motion('.buddy-bubble'), 'buddy-peek');
  await p.clock.runFor(10000);
  assert.notEqual(await cue.innerText(), opening);
  assert.equal(await motion('.buddy-bubble'), 'buddy-hop');
  assert.equal(await motion('.buddy-stars'), 'buddy-spark');
  await row.locator('.demo-buddy').click();
  assert.equal(await motion('.buddy-eye'), 'buddy-smile');
  assert.equal(await motion('.buddy-bubble'), 'buddy-nod');
  await p.locator('#demo-source').evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await p.locator('#demo-labs[data-playback="offscreen"]').waitFor();
  assert.equal(await row.getAttribute('data-finished'), null);
  assert.ok(await p.locator('.demo-tutor').evaluateAll((nodes) =>
    nodes.every((node) => getComputedStyle(node).animationName === 'none'),
  ));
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
