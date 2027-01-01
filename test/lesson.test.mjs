import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arc, areaPath, fmt, midpoint, X, Y } from '../src/lib/lesson.ts';

test('overlay follows 3x², including both original and new upper bounds', () => {
  assert.equal(arc(0, 2), 'M48 251 Q268 251 488 47');
  assert.equal(areaPath(1, 2), 'M268 200 Q378 149 488 47 V251 H268 Z');
  assert.equal(X(1.5), 378);
  assert.equal(Y(1.5), 136.25);
  assert.equal(fmt(1.5 ** 3), '3.375');
  assert.equal(fmt(1.8 ** 3 - 1), '4.832');
});

test('each of 352 slider settings tiles its selected interval at midpoint heights', () => {
  for (let t = 10; t <= 20; t++) {
    const b = t / 10;
    for (let n = 1; n <= 32; n++) {
      const { bars, estimate } = midpoint(b, n);
      assert.equal(bars.length, n);
      assert.ok(Math.abs(estimate - b ** 3 * (1 - 1 / (4 * n * n))) < 1e-12);
      assert.ok(Number(fmt(estimate, 4)) < Number(fmt(b ** 3)));
      assert.ok(Math.abs(bars.at(-1).x + bars.at(-1).width - X(b)) < 1e-9);
      for (const [i, bar] of bars.entries()) {
        assert.equal(bar.y + bar.height, 251);
        assert.ok(Math.abs(bar.y - Y((i + .5) * b / n)) < 1e-9);
      }
    }
  }
  assert.equal(midpoint(2, 2).estimate, 7.5);
  assert.equal(midpoint(2, 32).estimate, 7.998046875);
});
