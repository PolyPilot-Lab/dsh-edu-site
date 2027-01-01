import assert from 'node:assert/strict';
import test from 'node:test';
import { releaseManifest, selectRelease } from '../tools/release.mjs';

function fixture(tag = 'v9.7.3', { draft = false, prerelease = false } = {}) {
  const version = tag.slice(1);
  const names = [`DSH-EDU-${version}-android-arm64.apk`, 'SHA256SUMS.txt', `DSH-EDU-${version}-macos-arm64.zip`];
  return {
    tag_name: tag, draft, prerelease,
    assets: names.map((name, i) => ({
      name, size: 100 + i, state: 'uploaded', digest: 'sha256:' + String(i).repeat(64),
      browser_download_url: `https://github.com/PolyPilot-Lab/dsh-edu/releases/download/${tag}/${name}`,
    })),
  };
}

test('all website links, sizes and SHA-256 values follow one release', () => {
  const data = fixture();
  const release = releaseManifest(data);
  assert.equal(release.tag, 'v9.7.3');
  assert.equal(release.notes, 'https://github.com/PolyPilot-Lab/dsh-edu/releases/tag/v9.7.3');
  for (const [key, i] of [['macos', 2], ['android', 0], ['checksums', 1]]) {
    assert.deepEqual(release[key], {
      url: data.assets[i].browser_download_url, bytes: 100 + i, sha256: String(i).repeat(64),
    });
  }
});

test('accept SemVer pre-releases such as v0.5.0-alpha and v0.5.0-alpha.1', () => {
  for (const tag of ['v0.5.0-alpha', 'v0.5.0-alpha.1', 'v1.3.0-rc.1']) {
    const data = fixture(tag, { prerelease: true });
    const release = releaseManifest(data);
    assert.equal(release.tag, tag);
    assert.equal(release.notes, `https://github.com/PolyPilot-Lab/dsh-edu/releases/tag/${tag}`);
    assert.equal(release.macos.url, data.assets[2].browser_download_url);
    assert.equal(release.android.url, data.assets[0].browser_download_url);
  }
});

test('keep the GitHub prerelease flag even without a tag suffix', () => {
  assert.equal(releaseManifest(fixture('v2.1.0', { prerelease: true })).prerelease, true);
  assert.equal(releaseManifest(fixture('v2.1.0')).prerelease, false);
});

test('selectRelease skips drafts and picks the newest published release', () => {
  const alpha = fixture('v0.5.0-alpha', { prerelease: true });
  const older = fixture('v2.1.0');
  const selected = selectRelease([fixture('v0.5.1-alpha', { draft: true, prerelease: true }), alpha, older]);
  assert.equal(selected.tag, 'v0.5.0-alpha');
  assert.throws(() => selectRelease([fixture('v0.5.1-alpha', { draft: true })]), /No published release/);
  assert.throws(() => selectRelease([]), /No published release/);
});

test('reject drafts and malformed tags', () => {
  for (const change of [
    { draft: true },
    { prerelease: null },
    { tag_name: 'alpha' },
    { tag_name: 'v0.5' },
    { tag_name: 'v0.5.0-' },
    { tag_name: 'v0.5.0-alpha..1' },
    { tag_name: 'v0.5.0+1' },
  ]) {
    assert.throws(() => releaseManifest({ ...fixture(), ...change }), /published/);
  }
});

test('do not publish a partially uploaded release', () => {
  for (let i = 0; i < 3; i++) {
    const data = fixture();
    data.assets.splice(i, 1);
    assert.throws(() => releaseManifest(data), /incomplete/);
  }
});

test('reject incomplete metadata, other origins and version mismatches', () => {
  for (const change of [{ size: 0 }, { state: 'starter' }, { digest: null },
    { browser_download_url: 'https://example.org/app.apk' },
    { name: 'DSH-EDU-9.7.2-android-arm64.apk' }]) {
    const data = fixture();
    Object.assign(data.assets[0], change);
    assert.throws(() => releaseManifest(data), /incomplete/);
  }
});
