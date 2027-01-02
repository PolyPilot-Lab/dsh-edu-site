import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

test('each subject is named at the destination and in the demo index', async (t) => {
  const page = await home(t, { width: 320 });
  const subjects = ['大学数学', '数据结构', '大学物理', '经济学', '大学英语'];
  const links = page.locator('.demo-index a');
  assert.deepEqual(await links.locator('.index-subject').allTextContents(), subjects);
  for (const [i, subject] of subjects.entries()) {
    const id = await links.nth(i).getAttribute('href');
    assert.ok((await page.innerText(id + ' .lesson-number')).endsWith(subject));
  }
});

test('breadth-first playback and rewind keep the graph, queue and visit order in sync', async (t) => {
  const page = await home(t, { width: 320 });
  const slider = page.locator('#home-voice-step');
  const visible = page.locator('#demo-voice [data-line]:visible');
  const queues = ['BC', 'CD', 'DE', 'E', ''];
  for (const [step, i] of [0, 1, 2, 3, 4, 3, 2, 1, 0].entries()) {
    if (step) await slider.press(step < queues.length ? 'ArrowRight' : 'ArrowLeft');
    const queue = await visible.locator('.queue b').allTextContents();
    assert.equal(queue.join(''), queues[i]);
    const visited = [...'ABCDE'].slice(0, i + 1);
    assert.deepEqual(await page.locator('#demo-voice .vertex:not([data-pending]) text').allTextContents(), visited);
    assert.equal(await visible.locator('.order strong').textContent(), visited.join('→'));
  }
});

test('the ray and both angle readouts follow the slider, including normal incidence', async (t) => {
  const page = await home(t);
  for (const [angle, water] of [[20, '14.9'], [40, '28.8'], [80, '47.6'], [0, '0.0'], [20, '14.9']]) {
    await page.locator('#home-incidence').evaluate((input, angle) => {
      input.valueAsNumber = angle;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, angle);
    assert.equal(await page.textContent('#incident-angle'), angle + '°');
    assert.equal(await page.textContent('#water-angle'), water + '°');
    const rotation = await page.locator('#bent-ray').evaluate(el => el.transform.baseVal.getItem(0).angle);
    assert.equal((-rotation).toFixed(1), water);
    assert.equal(await page.getAttribute('#home-incidence', 'aria-valuetext'), '入射角 ' + angle + '°，折射角 ' + water + '°');
  }
});

test('the missing fee can be covered again and only the student reveals the last entry time', async (t) => {
  const page = await home(t);
  const diagnosis = page.locator('#demo-scratch .diagnosis');
  await page.press('#home-scratch-split', 'End');
  assert.match(await diagnosis.innerText(), /120 − 50 − 30 = 40 元/);
  await page.press('#home-scratch-split', 'Home');
  assert.doesNotMatch(await diagnosis.innerText(), /40 元/);
  await page.press('#home-reference', 'End');
  const answer = page.locator('#demo-source details p');
  assert.equal(await answer.isVisible(), false);
  await page.click('#demo-source summary');
  assert.match(await answer.innerText(), /18:30.*晚了 15 分钟/);
});

test('static solutions and the native answer disclosure work without scripting', async (t) => {
  const page = await home(t, { javaScriptEnabled: false, width: 320 });
  assert.equal(await page.innerText('#demo-voice [data-line]:visible .order strong'), 'A→B→C→D→E');
  assert.match(await page.innerText('#panel-branch'), /40°.*28.8°/);
  assert.match(await page.innerText('#demo-scratch .diagnosis'), /40 元/);
  await page.click('#demo-source summary');
  assert.match(await page.innerText('#demo-source details'), /18:30/);
});
