import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

test('each subject is named at the destination and in the demo index', async (t) => {
  const page = await home(t, { width: 320 });
  const subjects = ['大学数学', '数据结构', '大学物理', '经济学', '科技英语'];
  const links = page.locator('.demo-index a');
  assert.deepEqual(await links.locator('.index-subject').allTextContents(), subjects);
  for (const [i, subject] of subjects.entries()) {
    const id = await links.nth(i).getAttribute('href');
    assert.ok((await page.innerText(id + ' .lesson-number')).endsWith(subject));
  }
});

test('rewinding Dijkstra restores tentative distances separately from the final route', async (t) => {
  const page = await home(t, { width: 320 });
  const slider = page.locator('#home-voice-step');
  const visible = page.locator('#demo-voice [data-line]:visible');
  const distances = ['7 2 ∞ ∞', '3 2 5 10', '3 2 5 10', '3 2 5 6', '3 2 5 6'];
  const routes = ['未到达', 'A→C→E', 'A→C→E', 'A→C→D→E', 'A→C→D→E'];
  for (const [step, i] of [0, 1, 2, 3, 4, 3, 2, 1, 0].entries()) {
    if (step) await slider.press(step < distances.length ? 'ArrowRight' : 'ArrowLeft');
    assert.equal((await visible.locator('.distances b').allTextContents()).join(' '), distances[i]);
    const settled = await page.locator('#demo-voice .vertex:not([data-pending]) text').allTextContents();
    assert.deepEqual(settled, [...'ACBDE'].slice(0, i + 1));
    assert.equal(await visible.locator('.order strong').textContent(), routes[i]);
  }
});

test('the refracted ray grazes the surface, disappears, then returns on reversal', async (t) => {
  const page = await home(t);
  for (const [angle, air] of [[20, '27.1'], [30, '41.8'], [48.6, '90.0'], [48.7, null], [80, null], [0, '0.0'], [20, '27.1']]) {
    await page.locator('#home-incidence').evaluate((input, angle) => {
      input.valueAsNumber = angle;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, angle);
    assert.equal(await page.textContent('#incident-angle'), angle + '°');
    assert.equal(await page.textContent('#water-angle'), air ? air + '°' : '全反射');
    assert.equal(await page.isVisible('#bent-ray'), air !== null);
    if (air) {
      const rotation = await page.locator('#bent-ray').evaluate(el => el.transform.baseVal.getItem(0).angle);
      assert.equal((-rotation).toFixed(1), air);
    }
    assert.equal(await page.getAttribute('#home-incidence', 'aria-valuetext'),
      '入射角 ' + angle + '°，' + (air ? '折射角 ' + air + '°' : '全反射'));
  }
});

test('the Cournot correction rewinds and capacity stops binding at 36', async (t) => {
  const page = await home(t, { width: 320 });
  const diagnosis = page.locator('#demo-scratch .diagnosis');
  await page.press('#home-scratch-split', 'End');
  assert.match(await diagnosis.innerText(), /甲产 24，乙就该产 42/);
  await page.press('#home-scratch-split', 'Home');
  assert.doesNotMatch(await diagnosis.innerText(), /乙就该产 42/);
  await page.click('#demo-scratch summary');
  for (const [k,x,y,p] of [[12,12,48,60], [24,24,42,54], [30,30,39,51], [36,36,36,48], [48,36,36,48]]) {
    await page.getByRole('button', {name:String(k), exact:true}).click();
    assert.equal(await page.innerText('#demo-scratch [data-result]:visible'),
      '产能 ' + k + '　甲产 ' + x + '，乙产 ' + y + '，价格 ' + p + '。');
    assert.equal(await page.getAttribute('#demo-scratch [data-cap]:visible', 'data-cap'), String(k));
  }
});

test('the transit radius calculation stays covered until requested', async (t) => {
  const page = await home(t);
  await page.press('#home-reference', 'End');
  const answer = page.locator('#demo-source details p');
  assert.equal(await answer.isVisible(), false);
  await page.click('#demo-source summary');
  assert.match(await answer.innerText(), /0.008 . 0.8 = 1%.*√0.01 = 10%/);
});

test('static solutions and the native answer disclosure work without scripting', async (t) => {
  const page = await home(t, { javaScriptEnabled: false, width: 320 });
  assert.equal(await page.innerText('#demo-voice [data-line]:visible .order strong'), 'A→C→D→E');
  assert.match(await page.innerText('#panel-branch'), /48.6°.*全反射/);
  assert.match(await page.innerText('#demo-scratch .diagnosis'), /甲产 24，乙就该产 42/);
  await page.click('#demo-source summary');
  assert.match(await page.innerText('#demo-source details'), /√0.01 = 10%/);
});
