import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, integral, sketch, variants } from '../src/lib/practice.ts';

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
    const { curve, area, ticks, rightY } = sketch(v);
    assert.equal(ticks[end].x, 435);
    assert.ok(curve.endsWith(`435 ${rightY}`));
    assert.ok(area.startsWith(`M${ticks[start].x} ${ticks[start].y} `));
    assert.ok(area.endsWith(`435 ${rightY}V239 H${ticks[start].x}Z`));
  }
});

test('the graph and the practice record describe the same three variants', () => {
  assert.deepEqual(variants.map(integral), ['∫₀² 3x² dx', '∫₁³ (2x + 1) dx', '∫₀² (4 − x) dx']);
  assert.equal(sketch(variants[0]).curve, 'M45 239 Q240 239 435 53');
  assert.equal(sketch(variants[0]).ticks[1].y, 192.5);
  assert.equal(sketch(variants[1]).ticks[1].x, 175);
  assert.equal(sketch(variants[2]).rightY, 146);
});
