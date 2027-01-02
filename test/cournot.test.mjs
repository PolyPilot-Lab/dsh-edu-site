import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equilibrium } from '../src/lib/cournot.ts';

test('each capacity gives mutual best responses and satisfies complementary slackness', () => {
  for (let k = 0; k <= 60; k += 0.25) {
    const { x, y, price, marginalProfit } = equilibrium(k);
    assert.equal(price, 120 - x - y);
    assert.equal(y, (108 - x) / 2);
    assert.equal(x, Math.min(k, (108 - y) / 2));
    assert.equal(marginalProfit, price - 12 - x);
    assert.ok(marginalProfit >= 0);
    assert.equal(marginalProfit * (k - x), 0);
  }
  assert.deepEqual(equilibrium(24), {x:24, y:42, price:54, marginalProfit:18});
  assert.deepEqual(equilibrium(48), equilibrium(36));
});
