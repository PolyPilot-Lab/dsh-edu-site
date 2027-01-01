import { writeFile } from 'node:fs/promises';

const repository = 'PolyPilot-Lab/dsh-edu';
const releases = `https://github.com/${repository}/releases`;
const versionTag = /^v\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?$/;

export function releaseManifest(release) {
  const { tag_name: tag, draft, prerelease, assets } = release ?? {};
  if (draft !== false || typeof prerelease !== 'boolean' || !versionTag.test(tag) || !Array.isArray(assets)) {
    throw new Error('Expected a published vX.Y.Z or pre-release tag');
  }
  const file = (name) => {
    const asset = assets.find((a) => a.name === name);
    const url = `${releases}/download/${tag}/${name}`;
    if (asset?.state !== 'uploaded' || asset.browser_download_url !== url ||
        !Number.isSafeInteger(asset.size) || asset.size <= 0 ||
        !/^sha256:[a-f0-9]{64}$/.test(asset.digest)) {
      throw new Error(`Missing or incomplete release asset: ${name}`);
    }
    return { url, bytes: asset.size, sha256: asset.digest.slice(7) };
  };
  const prefix = 'DSH-EDU-' + tag.slice(1);
  return {
    tag,
    prerelease,
    notes: `${releases}/tag/${tag}`,
    macos: file(prefix + '-macos-arm64.zip'),
    android: file(prefix + '-android-arm64.apk'),
    checksums: file('SHA256SUMS.txt'),
  };
}

export function selectRelease(list) {
  if (!Array.isArray(list)) {
    throw new Error('Expected a list of GitHub releases');
  }
  const release = list.find((item) => item?.draft === false);
  if (!release) {
    throw new Error('No published release found');
  }
  return releaseManifest(release);
}

if (import.meta.main) {
  const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=20`, {
    headers: {
      Accept: 'application/vnd.github+json',
      ...(process.env.GH_TOKEN && { Authorization: `Bearer ${process.env.GH_TOKEN}` }),
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`GitHub Releases returned HTTP ${response.status}`);
  const manifest = selectRelease(await response.json());
  await writeFile(new URL('../src/data/release.json', import.meta.url),
    JSON.stringify(manifest, null, 2) + '\n');
  console.log('Release ready:', manifest.tag);
}
