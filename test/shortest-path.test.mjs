import { test } from 'node:test';
import assert from 'node:assert/strict';
import { edges, steps, vertices } from '../src/lib/shortest-path.ts';

test('Dijkstra relaxes both shortcuts before settling E, keeping earlier paths for replay', () => {
  assert.deepEqual(steps.map(s => s.node), [...'ACBDE']);
  assert.deepEqual(steps.map(s => vertices.map(v => s.distance[v])), [
    [0, 7, 2, Infinity, Infinity],
    [0, 3, 2, 5, 10],
    [0, 3, 2, 5, 10],
    [0, 3, 2, 5, 6],
    [0, 3, 2, 5, 6],
  ]);
  assert.deepEqual(steps.map(s => s.route.join('')), ['', 'ACE', 'ACE', 'ACDE', 'ACDE']);
  for (const { distance, route } of steps.slice(1)) {
    let cost = 0;
    for (let i = 1; i < route.length; i++) {
      const link = route.slice(i - 1, i + 1);
      const [, , weight] = edges.find(([a, b]) => link.includes(a) && link.includes(b));
      cost += weight;
    }
    assert.equal(cost, distance.E);
  }
});
