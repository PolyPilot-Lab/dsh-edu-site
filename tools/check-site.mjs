import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const output = new URL('../dist/', import.meta.url);
assert(existsSync(new URL('index.html', output)), 'Missing home page');
for (const path of readdirSync(output, { recursive: true })) {
  if (!/\.(html|css|js)$/.test(path)) continue;
  const content = readFileSync(new URL(path, output), 'utf8');
  // Do not let a CDN dependency block the first paint in mainland China.
  for (const [, host] of content.matchAll(/https?:\/\/([\w.-]+)/g)) {
    assert(['dsh-edu.com', 'github.com', 'www.w3.org', 'gsap.com'].includes(host),
      `${path}: unexpected origin ${host}`);
  }
  if (!path.endsWith('.html') && !path.endsWith('.css')) continue;
  for (const [, asset] of content.matchAll(/(?:src=|href=|url\()["']?(\/[^"'?#)\s]*)/g)) {
    assert(existsSync(new URL('.' + asset, output)), `${path}: missing ${asset}`);
  }
}
