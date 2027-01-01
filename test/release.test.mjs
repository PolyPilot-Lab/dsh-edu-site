import assert from 'node:assert/strict';
import test from 'node:test';
import { releaseManifest } from '../tools/release.mjs';

function fixture() {
  const names = ['DSH-EDU-9.7.3-android-arm64.apk', 'SHA256SUMS.txt', 'DSH-EDU-9.7.3-macos-arm64.zip'];
  return {
    tag_name: 'v9.7.3', draft: false, prerelease: false,
    assets: names.map((name, i) => ({
      name, size: 100 + i, state: 'uploaded', digest: 'sha256:' + String(i).repeat(64),
      browser_download_url: `https://github.com/PolyPilot-Lab/dsh-edu/releases/download/v9.7.3/${name}`,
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

test('reject drafts, prereleases and unexpected tags', () => {
  for (const change of [{ draft: true }, { prerelease: true }, { tag_name: 'v1.3.0-rc.1' }]) {
    assert.throws(() => releaseManifest({ ...fixture(), ...change }), /stable/);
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
