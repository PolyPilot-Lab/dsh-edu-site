import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home } from './home.mjs';

for (const [width, height] of [[320,568], [820,1180], [1366,768]]) {
  test(`trial grades a hint, a fresh answer and a correction separately at ${width}px`, async (t) => {
    const page = await home(t, { width, height });
    await page.click('.platforms a');
    const slider = page.locator('#trial-x');
    const status = () => page.innerText('#trial-state');
    const check = () => page.click('#trial-check');
    const solve = async (x) => {
      await slider.press('Home');
      for (let i = -2; i < x; i += .25) await slider.press('ArrowRight');
      assert.equal(await page.innerText('#trial-slope'), '0');
      assert.equal(await page.innerText('#trial-stiffness'), String(12 * (x*x - 1)).replace('-', '−'));
      await check();
      assert.equal(await slider.isDisabled(), true);
    };
    await page.click('#trial-hint');
    assert.match(await page.innerText('#trial-feedback'), /U″ < 0/);
    await solve(0);
    assert.equal(await status(), '待独立过');
    await check();
    assert.match(await page.innerText('#trial-formula'), /x⁴ − 6x² . 4.5x/);
    await solve(1.5);
    assert.equal(await status(), '独立过');
    await check();
    await check();
    assert.match(await page.innerText('#trial-feedback'), /稳定平衡/);
    await solve(1);
    assert.match(await page.innerText('#trial-feedback'), /二重根/);
    assert.equal(await status(), '待独立过');
    await check();
    assert.equal(await status(), '尚未作答');
    assert.equal(await slider.inputValue(), '1.5');
    assert.equal(await page.innerText('#record'), '待独立过');
    await page.click('#trial summary');
    assert.match(await page.innerText('#trial details'), /受助原题/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  });
}

test('a tablet can drag the graph, rotate, and finish without losing the point', async (t) => {
  const page = await home(t, { width: 768, height: 1024, isMobile: true, hasTouch: true });
  await page.tap('.platforms a');
  const plot = page.locator('#trial-plot');
  const { x, y, width, height } = await plot.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  for (let step = 0; step <= 8; step++) {
    await send(step ? 'touchMove' : 'touchStart', [{ x: x + width * (.8 - step * .0375), y: y + .65 * height, id: 1 }]);
  }
  await send('touchEnd', []);
  assert.equal(await page.inputValue('#trial-x'), '0');
  await page.setViewportSize({width:1024,height:768});
  await page.tap('#trial-check');
  assert.equal(await page.innerText('#trial-state'), '独立过');
});

for (const target of ['#trial-x', '#trial-plot']) {
  test(`scrolling vertically over ${target} keeps the answer`, async (t) => {
    const page = await home(t, { width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.tap('.platforms a');
    const {x, y, width, height} = await page.locator(target).boundingBox();
    const before = await page.evaluate(() => scrollY);
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', {type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{x: x + width * .2, y: y + height / 2 - i * 15, id: 1}]});
    }
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
    await page.waitForFunction((start) => scrollY > start, before);
    assert.equal(await page.inputValue('#trial-x'), '1.5');
  });
}

test('the trial supplies a worked example when JavaScript is disabled', async (t) => {
  const page = await home(t, { width: 320, javaScriptEnabled: false });
  assert.equal(await page.isVisible('#trial-check'), false);
  assert.match(await page.innerText('#trial'), /x = 0 处/);
});

test('zooming the plot with two fingers leaves the point in place', async (t) => {
  const page = await home(t, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.tap('.platforms a');
  const { x, y, width, height } = await page.locator('#trial-plot').boundingBox();
  const cdp = await page.context().newCDPSession(page);
  for (let i = 0; i <= 6; i++) {
    const points = [-1, 1].map((direction, id) => ({
      id: id + 1, x: x + width / 2 + direction * (30 + 8 * i), y: y + height / 2,
    }));
    await cdp.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: points });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => visualViewport.scale > 1);
  assert.equal(await page.inputValue('#trial-x'), '1.5');
});
