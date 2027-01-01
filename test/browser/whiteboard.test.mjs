import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home, mount } from './home.mjs';

const motion = { reducedMotion: 'no-preference' };

function positions(page) {
  return page.evaluate(() =>
    ['h1', '.download-cta', '#plot', '#records', '.nav .history'].map((selector) => {
      const { x, y } = document.querySelector(selector).getBoundingClientRect();
      return [x, y];
    }),
  );
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1440, 756],
]) {
  test(`mounting the lesson leaves the page in place at ${width}px`, async (t) => {
    const page = await home(t, { width, height, delayed: true, ...motion });
    const before = await positions(page);
    assert.equal(await page.isVisible('#try-it'), false);
    assert.equal(await page.isVisible('#equation'), false);
    await mount(page);
    assert.deepEqual(await positions(page), before);
    await page.clock.runFor(3900);
    assert.deepEqual(await positions(page), before);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  });
}

test('a late module never erases a fully displayed solution', async (t) => {
  const page = await home(t, { delayed: true, ...motion });
  await page.clock.runFor(1500);
  assert.equal(await page.isVisible('#equation'), true);
  await mount(page);
  assert.equal(await page.innerText('#play span'), '重播');
  assert.equal(await page.inputValue('#limit'), '2');
  assert.equal(await page.textContent('#equation'), '2³ = 8');
});

test('one question stays readable through the sweep, pause and handwriting', async (t) => {
  const page = await home(t, motion);
  const question = await page.innerText('#explain');
  assert.match(question, /翻倍吗/);
  await page.clock.runFor(260);
  assert.equal(await page.innerText('#explain'), question);
  await page.clock.runFor(1300);
  assert.equal(await page.innerText('#explain'), question);
  await page.click('#play');
  const pose = await page.getAttribute('#pen', 'transform');
  await page.clock.runFor(4100);
  assert.equal(await page.getAttribute('#pen', 'transform'), pose);
  await page.click('#play');
  await page.clock.runFor(350);
  assert.notEqual(await page.getAttribute('#pen', 'transform'), pose);
  await page.clock.runFor(2100);
  assert.match(await page.innerText('#explain'), /增至 8/);
  assert.equal(await page.innerText('#play span'), '重播');
});

test('keyboard takes over during the sweep and during subdivision', async (t) => {
  const page = await home(t, motion);
  await page.clock.runFor(200);
  await page.press('#limit', 'Home');
  await page.clock.runFor(4000);
  assert.equal(await page.textContent('#equation'), '1³ = 1');
  await page.press('#limit', 'End');
  await page.click('#follow');
  await page.clock.runFor(520);
  await page.press('#limit', 'Home');
  await page.clock.runFor(3000);
  assert.equal(await page.locator('#bars rect').count(), 1);
  assert.match(await page.innerText('#explain'), /约 6，精确值 8/);
});

test('static explanation and download survive disabled scripting', async (t) => {
  const page = await home(t, { javaScriptEnabled: false, width: 320 });
  assert.match(await page.innerText('#lesson'), /原函数/);
  assert.equal(await page.isVisible('#play'), false);
  assert.equal(await page.isVisible('.download-cta'), true);
});

test('reduced motion keeps the answer and the independent retest is earned', async (t) => {
  const page = await home(t, { width: 390, height: 844, colorScheme: 'dark' });
  assert.equal(await page.innerText('#play span'), '重播');
  assert.equal(await page.textContent('#equation'), '2³ = 8');
  await page.click('#try-it');
  await page.click('.hint');
  await page.click('#back-board');
  await page.click('#try-it');
  await page.fill('#result', '27');
  await page.press('#result', 'Enter');
  assert.equal(await page.innerText('#record'), '待独立过');
  await page.click('#another');
  await page.fill('#result', '１０．０');
  await page.press('#result', 'Enter');
  assert.equal(await page.innerText('#record'), '✓ 独立过');
});
