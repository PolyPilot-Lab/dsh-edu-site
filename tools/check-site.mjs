import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// Compare with the installed licenses so dependency upgrades are covered too.
const bundled = readdirSync(new URL('../dist/_astro/', import.meta.url))
  .filter(name => name.endsWith('.js'))
  .map(name => readFileSync(new URL('../dist/_astro/' + name, import.meta.url), 'utf8'))
  .join('\n');
const dependency = path => readFileSync(new URL('../node_modules/' + path, import.meta.url), 'utf8');
assert(bundled.includes(dependency('lenis/LICENSE')), 'Missing Lenis MIT license');
// Minification can remove indentation inside license comments.
const normalize = text => text.replace(/\n[ \t]+/g, '\n');
const scripts = normalize(bundled);
for (const name of ['gsap-core', 'CSSPlugin', 'DrawSVGPlugin', 'ScrollTrigger', 'Observer']) {
  const header = dependency(`gsap/${name}.js`).match(/\/\*![\s\S]*?\*\//)?.[0];
  assert(header && scripts.includes(normalize(header)), `Missing ${name} license notice`);
}

const output = new URL('../dist/', import.meta.url);
const site = new URL(process.env.SITE_URL ?? 'https://dsh-edu.com/');
const base = site.pathname.replace(/\/?$/, '/');
for (const path of readdirSync(output, { recursive: true })) {
  if (!/\.(html|css|js)$/.test(path)) continue;
  const content = readFileSync(new URL(path, output), 'utf8');
  // Do not let a CDN dependency block the first paint in mainland China.
  for (const [, host] of content.matchAll(/https?:\/\/([\w.-]+)/g)) {
    assert([site.hostname, 'github.com', 'www.w3.org', 'gsap.com'].includes(host),
      `${path}: unexpected origin ${host}`);
  }
  if (!path.endsWith('.html') && !path.endsWith('.css')) continue;
  for (const [, asset] of content.matchAll(/(?:src=|href=|url\()["']?(\/[^"'?#)\s]*)/g)) {
    assert(asset.startsWith(base), `${path}: outside the site base: ${asset}`);
    const local = asset.slice(base.length);
    const target = asset.endsWith('/') ? local + 'index.html' : local;
    assert(existsSync(new URL(target, output)), `${path}: missing ${asset}`);
  }
}

const release = JSON.parse(readFileSync(new URL('release.json', output), 'utf8'));
for (const page of ['index.html', 'tools/index.html']) {
  const html = readFileSync(new URL(page, output), 'utf8');
  const canonical = new URL(base + page.replace('index.html', ''), site);
  assert(html.includes(`rel="canonical" href="${canonical}"`), `${page}: wrong canonical URL`);
  assert(html.includes(`content="${site.origin}${base}og.jpg"`), `${page}: wrong social image`);
  assert(html.includes(release.tag), `${page}: missing release tag`);
  for (const url of [release.notes, release.macos.url, release.android.url, release.checksums.url]) {
    assert(html.includes(`href="${url}"`), `${page}: missing link to ${url}`);
  }
}
