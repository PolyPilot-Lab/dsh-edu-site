import assert from 'node:assert/strict';
import { test } from 'node:test';
import { airAngle, criticalAngle, criticalTick } from '../src/lib/refraction.ts';

test('the water–air boundary gives grazing refraction only at the exact critical angle', () => {
  const sine = (degrees) => Math.sin(degrees * Math.PI / 180);
  assert.equal(criticalTick, 48.6);
  assert.ok(Math.abs(sine(criticalAngle) - 3 / 4) < 1e-12);
  assert.equal(airAngle(criticalAngle), 90);
  assert.equal(airAngle(criticalAngle + 1e-8), null);
  assert.equal(airAngle(0), 0);
  for (let i = 1; i <= 800; i++) {
    const incidence = i / 10;
    const refracted = airAngle(incidence);
    if (sine(incidence) > 0.75) {
      assert.equal(refracted, null);
    } else {
      assert.ok(refracted > incidence && refracted < 90);
      assert.ok(Math.abs(sine(refracted) - (4 / 3) * sine(incidence)) < 1e-12);
    }
  }
});
