import { readFile, writeFile } from 'node:fs/promises';

const repositories = ['ccch1mneyyy/dsh-Go', 'SenmuuuuW/dsh-Grind'];
const snapshot = new URL('../src/data/credits.json', import.meta.url);
const count = (n) => Number.isSafeInteger(n) && n >= 0;

// Only accept the date and counts. Links, authors and attribution stay in source.
export function readSnapshot(data, today) {
  const day = data?.asOf;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today ||
      !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) return;
  const result = { asOf: day };
  for (const repo of repositories) {
    const { stars, forks } = data[repo] ?? {};
    if (!count(stars) || !count(forks)) return;
    result[repo] = { stars, forks };
  }
  return result;
}

export async function refreshCredits(today, previous, request) {
  if (previous?.asOf === today) return previous;
  try {
    const stats = await Promise.all(repositories.map(async (repo) => {
      const data = await request(repo);
      if (data.full_name !== repo || !count(data.stargazers_count) || !count(data.forks_count)) {
        throw new Error('Invalid GitHub statistics for ' + repo);
      }
      return [repo, { stars: data.stargazers_count, forks: data.forks_count }];
    }));
    return { asOf: today, ...Object.fromEntries(stats) };
  } catch (error) {
    if (!previous) throw error;
    console.warn('Keeping project counts from', previous.asOf, error.message);
    return previous;
  }
}

if (import.meta.main) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format();
  const bundled = readSnapshot(JSON.parse(await readFile(snapshot, 'utf8')), today);
  let live;
  if (process.argv[2]) {
    try {
      live = readSnapshot(JSON.parse(await readFile(process.argv[2], 'utf8')), today);
    } catch {
      // The site may not have published its first snapshot yet.
    }
  }
  const previous = live && (!bundled || live.asOf >= bundled.asOf) ? live : bundled;
  const data = await refreshCredits(today, previous, async (repo) => {
    const response = await fetch('https://api.github.com/repos/' + repo, {
      headers: process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {},
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(repo + ' returned HTTP ' + response.status);
    return response.json();
  });
  await writeFile(snapshot, JSON.stringify(data, null, 2) + '\n');
  console.log('Project statistics as of', data.asOf);
}
