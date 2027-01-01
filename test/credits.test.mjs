import assert from 'node:assert/strict';
import test from 'node:test';
import { readSnapshot, refreshCredits } from '../tools/credits.mjs';

const today = '2027-01-02';
const go = 'ccch1mneyyy/dsh-Go';
const grind = 'SenmuuuuW/dsh-Grind';
const prior = { asOf: '2027-01-01', [go]: { stars: 20, forks: 4 }, [grind]: { stars: 1, forks: 0 } };

test('only names from the site and complete numeric counts enter the daily snapshot', async () => {
  const fresh = await refreshCredits(today, prior, async (repo) => ({
    full_name: repo, stargazers_count: repo === go ? 23 : 5, forks_count: 1, html_url: 'ignored',
  }));
  assert.deepEqual(fresh, { asOf: today, [go]: { stars: 23, forks: 1 }, [grind]: { stars: 5, forks: 1 } });
  let calls = 0;
  assert.deepEqual(await refreshCredits(today, fresh, () => { calls++; }), fresh);
  assert.equal(calls, 0);
});

test('failed or mismatched results keep both original records and their date', async () => {
  for (const error of ['outage', 'renamed', 'invalid']) {
    const data = await refreshCredits(today, prior, async (repo) => {
      if (repo === go) return { full_name: go, stargazers_count: 30, forks_count: 5 };
      if (error === 'outage') throw new Error('unavailable');
      return { full_name: error === 'renamed' ? go : grind, stargazers_count: error === 'invalid' ? -1 : 99, forks_count: 2 };
    });
    assert.deepEqual(data, prior);
  }
});

test('discard invalid dates and incomplete counts from the published cache', () => {
  for (const asOf of ['2027-01-03', '2026-02-30', '2027-01', null]) {
    assert.equal(readSnapshot({ ...prior, asOf }, today), undefined);
  }
  for (const stars of [-1, 1.2, null, '2', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(readSnapshot({ ...prior, [go]: { stars, forks: 1 } }, today), undefined);
  }
  assert.equal(readSnapshot({ ...prior, [grind]: undefined }, today), undefined);
  assert.deepEqual(readSnapshot({ ...prior, extra: 'ignored' }, today), prior);
});

test('a double outage stops publication instead of rolling back to bundled counts', async () => {
  const unavailable = async () => { throw new Error('GitHub unavailable'); };
  for (const live of [undefined, { ...prior, [go]: null }]) {
    await assert.rejects(refreshCredits(today, readSnapshot(live, today), unavailable), /GitHub unavailable/);
  }
});
