import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, sketch, variants } from '../src/lib/practice.ts';

test('only an unaided first choice clears the original example', () => {
  const outcome = (...actions) => actions.reduce(evaluate, 'fresh');
  assert.equal(outcome('correct'), 'independent');
  assert.equal(outcome('hint', 'correct'), 'assisted');
  assert.equal(outcome('wrong', 'correct'), 'assisted');
  assert.equal(outcome('hint', 'wrong', 'correct'), 'assisted');
  assert.equal(outcome('wrong', 'hint', 'correct'), 'assisted');
});

test('answers agree with the shaded functions on each interval', () => {
  for (const v of variants) {
    const { start, end, f } = v;
    // Simpson’s rule is exact for the linear and quadratic examples.
    const integral = (end - start) * (f(start) + 4 * f((start + end) / 2) + f(end)) / 6;
    assert.equal(v.answer, integral);
    assert.equal(v.choices.filter(x => x === v.answer).length, 1);
    const { curve, area, rightY } = sketch(v);
    assert.ok(curve.endsWith('226.0 ' + rightY.toFixed(1)));
    assert.ok(area.endsWith('226.0 ' + rightY.toFixed(1) + ' V163Z'));
  }
});
