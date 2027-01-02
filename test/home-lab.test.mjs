import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waveY, firstPeak, positives, elimination } from '../src/lib/home-lab.ts';

test('all 15 Fourier partial sums cross the target at every jump and preserve half-wave symmetry', () => {
  for (let n = 1; n <= 15; n++) {
    for (const x of [1, 3, 5, 7]) assert.ok(Math.abs(waveY(x / 8, n) - 100) < 1e-10);
    for (let x = 0; x < 0.75; x += 1 / 64) {
      assert.ok(Math.abs(waveY(x, n) + waveY(x + 0.25, n) - 200) < 1e-10);
    }
  }
  assert.equal(waveY(0.25, 1), 100 - 256 / Math.PI);
  assert.ok(waveY(0.125 + 1 / 120, 15) < 36); // finite series overshoot
});

test('Bayes chart agrees with the two 95% conditional rates across all 100 settings', () => {
  for (let p = 0.5; p <= 50; p += 0.5) {
    const { trueCount, falseCount, percent } = positives(p);
    assert.equal(trueCount / (40 * p), 0.95);
    assert.equal(falseCount / (40 * (100 - p)), 0.05);
    assert.equal(percent, 100 * trueCount / (trueCount + falseCount));
  }
  assert.equal(positives(1).percent.toFixed(1), '16.1');
});

test('each displayed matrix preserves the solution, changing only its highlighted row', () => {
  elimination.forEach(({ values, row }, step) => {
    for (let i = 0; i < 3; i++) {
      const read = (m) => m.slice(4 * i, 4 * i + 4);
      const [x,y,z,b] = read(values);
      for (const t of [-1, 0, 2.5, 3, 5]) {
        assert.equal((7 - 2*t)*x + (t - 1)*y + t*z, b);
      }
      if (step && i !== row) assert.deepEqual(read(values), read(elimination[step - 1].values));
    }
  });
  assert.deepEqual(elimination.at(-1).values, [1,0,2,7,0,1,-1,-1,0,0,0,0]);
});

test('first Gibbs peak is a local maximum measured relative to a full jump', () => {
  for (let n = 1; n <= 15; ++n) {
    const { fraction, y, overshoot } = firstPeak(n);
    assert.ok(waveY(fraction - 0.0001, n) > y && waveY(fraction + 0.0001, n) > y);
    assert.equal(overshoot, (36 - y) * 100 / (164 - 36));
  }
  assert.equal(firstPeak(15).overshoot.toFixed(2), '8.97');
  assert.deepEqual(positives(5), { trueCount: 190, falseCount: 190, percent: 50 });
});
