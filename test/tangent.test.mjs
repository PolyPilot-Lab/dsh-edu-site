import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, construction, curve, px, snapX, tangents } from '../src/lib/tangent.ts';

test('each double-well challenge has exactly one answer on the slider', () => {
  const steps = Array.from({ length: 17 }, (_, i) => i / 4 - 2);
  for (const [i, q] of tangents.entries()) {
    assert.equal(at(q, q.start).correct, false);
    assert.deepEqual(steps.filter((x) => at(q, x).correct), [[0], [1.5], [1]][i]);
    const value = x => at(q, x).y;
    for (const x of steps) {
      const { cx, cy, line, slope, stiffness } = construction(q, x);
      assert.equal(snapX(cx), x);
      assert.ok(cy > 12 && cy < 224);
      // Five-point differences are exact for quartic energies at these dyadic steps.
      const h = 0.125;
      const outer = value(x - 2*h) - value(x + 2*h);
      assert.equal(slope, (outer + 8*(value(x + h) - value(x - h))) / (12*h));
      assert.equal(stiffness, (16*(value(x + h) + value(x - h)) - 30*value(x)
        - value(x - 2*h) - value(x + 2*h)) / (12*h*h));
      const y = line.split(' ').map(Number);
      assert.equal(y[1] === y[3], slope === 0);
    }
    assert.ok(curve(q).startsWith('M' + px(-2.25) + ' '));
    assert.ok(!/NaN|Infinity/.test(curve(q)));
  }
});

test('the left minimum and the fold both have zero slope under the critical load', () => {
  const q = tangents[2];
  assert.deepEqual(at(q, -2), {y:-24, slope:0, stiffness:36, correct:false});
  assert.deepEqual(at(q, 1), {y:3, slope:0, stiffness:0, correct:true});
  for (const x of [.75, 1.25]) assert.ok(at(q, x).slope > 0);
});
