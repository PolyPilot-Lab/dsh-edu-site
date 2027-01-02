import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, construction, curve, px, snapX, tangents } from '../src/lib/tangent.ts';

test('each tangent goal can be reached in exactly one slider position', () => {
  const steps = Array.from({ length: 17 }, (_, i) => i / 4 - 2);
  for (const [index, q] of tangents.entries()) {
    assert.equal(at(q, q.start).correct, false);
    assert.deepEqual(steps.filter((x) => at(q, x).correct), [[.5], [-1], [-1.5]][index]);
    for (const x of steps) {
      const { cx, line, target } = construction(q, x);
      assert.equal(snapX(cx), x);
      assert.equal(line === target, at(q, x).correct);
      // The central difference is exact for a quadratic.
      assert.equal(at(q, x).slope, (at(q, x + .5).y - at(q, x - .5).y));
    }
    assert.ok(curve(q).startsWith('M' + px(-2) + ' '));
  }
});
