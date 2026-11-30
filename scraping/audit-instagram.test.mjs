import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jpegDimensions } from './audit-instagram.mjs';

test('reads baseline and progressive JPEG dimensions', () => {
  for (const marker of [0xc0, 0xc2]) {
    const fixture = Buffer.from([0xff, 0xd8, 0xff, marker, 0, 8, 8, 0, 150, 1, 44, 0, 0xff, 0xd9]);
    assert.deepEqual(jpegDimensions(fixture), { width: 300, height: 150 });
  }
});

test('rejects missing JPEG boundaries, truncated segments, and empty frames', () => {
  assert.throws(() => jpegDimensions(Buffer.from('<html>')));
  assert.throws(() => jpegDimensions(Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 20, 0xff, 0xd9])));
  assert.throws(() => jpegDimensions(Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 8, 8, 0, 0, 0, 0, 0, 0xff, 0xd9])));
});

test('saved provenance retains missing sources and unconfirmed rights', async () => {
  const manifest = JSON.parse(await readFile(new URL('./output/instagram/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.publicationAllowed, false);
  assert.equal(manifest.assets.length, 5);
  assert.equal(new Set(manifest.assets.map((asset) => asset.file)).size, 5);
  for (const asset of manifest.assets) {
    assert.match(asset.file, /^(scraping\/output\/instagram\/[^/]+|design\/logo\/source\/instagram-logo-150x150)\.jpg$/);
    assert.equal(asset.sourceProfile, 'https://www.instagram.com/holandeserrantebar/');
    assert.equal(asset.sourcePostUrl, null);
    assert.deepEqual(asset.usageRights, {
      publicationConfirmed: false, adaptationConfirmed: false, evidence: null,
    });
    assert.match(asset.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(asset.bytes) && asset.bytes > 0);
    assert.ok(Number.isSafeInteger(asset.width) && asset.width > 0);
    assert.ok(Number.isSafeInteger(asset.height) && asset.height > 0);
  }
});
