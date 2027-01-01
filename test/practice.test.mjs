import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, evaluate, integral, sketch, variants } from '../src/lib/practice.ts';

test('only an unaided first answer clears the original example', () => {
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
    assert.equal(checkAnswer(String(integral), v.answer), 'correct');
    const { curve, area, ticks, rightY } = sketch(v);
    assert.equal(ticks[end].x, 435);
    assert.ok(curve.endsWith(`435 ${rightY}`));
    assert.ok(area.startsWith(`M${ticks[start].x} ${ticks[start].y} `));
    assert.ok(area.endsWith(`435 ${rightY}V239 H${ticks[start].x}Z`));
  }
});

test('the graph and the practice record describe the same three variants', () => {
  assert.deepEqual(variants.map(integral), ['∫₀³ 3x² dx', '∫₁³ (2x + 1) dx', '∫₀² (4 − x) dx']);
  assert.equal(sketch(variants[0]).curve, 'M45 239 Q240 239 435 53');
  assert.deepEqual(variants.map(v => v.answer), [27, 10, 6]);
  const { ticks, heights } = sketch(variants[0]);
  assert.deepEqual(ticks.map(p => p.x), [45, 175, 305, 435]);
  assert.deepEqual(heights.map(p => p.height), [3, 12]);
  assert.equal(sketch(variants[1]).ticks[1].x, 175);
  assert.equal(sketch(variants[2]).rightY, 146);
});

test('checkAnswer accepts decimals and full-width input without rounding', () => {
  for (const raw of ['27', '  +0027.000  ', '２７', '　＋０２７．００　', '２7.０']) {
    assert.equal(checkAnswer(raw, 27), 'correct', raw);
  }
  for (const raw of ['8', '-27', '２７．１', '26.99999999999999999', '27.0000000000000001']) {
    assert.equal(checkAnswer(raw, 27), 'wrong', raw);
  }
  assert.equal(checkAnswer('.50', 0.5), 'correct');
  assert.equal(checkAnswer('－００２．０５', -2.05), 'correct');
  assert.equal(checkAnswer('-0.0', 0), 'correct');
});

test('malformed answers cannot be coerced into valid attempts', () => {
  for (const raw of ['', '　', '.', '＋', '27.', '2 7', '27..0', '27/1', '0/0', '3³', '²⁷', '㉗',
    '27cm', '27,0', '2.7e1', '0x1b', 'NaN', 'Infinity', '3 * 9', null, 27, true, ['27']]) {
    assert.equal(checkAnswer(raw, 27), 'invalid', String(raw));
  }
});

test('the first attempt remains assisted after a wrong answer or a hint', () => {
  for (const previous of ['missed', 'hinted']) {
    const result = checkAnswer('２７', variants[0].answer);
    assert.equal(evaluate(previous, result), 'assisted');
  }
  assert.equal(evaluate('fresh', checkAnswer('27', variants[0].answer)), 'independent');
  assert.equal(evaluate('assisted', 'correct'), 'assisted');
  assert.equal(evaluate('independent', 'hint'), 'independent');
});
