import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { overlap, prepareLogo, traceLogo, checkGeneratedSvg } from './trace-logo.mjs';

async function ring() {
  const pixels = Buffer.alloc(64 * 64 * 3, 10);
  for (let y = 12; y < 52; y++) for (let x = 12; x < 52; x++) {
    if (x >= 24 && x < 40 && y >= 24 && y < 40) continue;
    pixels.set([130, 195, 80], (y * 64 + x) * 3);
  }
  return sharp(pixels, { raw: { width: 64, height: 64, channels: 3 } }).png().toBuffer();
}

test('prepares a binary 2x mask while preserving the source bytes', async () => {
  const input = await ring();
  const hash = crypto.createHash('sha256').update(input).digest('hex');
  const prepared = await prepareLogo(input);
  assert.equal(prepared.width, 128);
  assert.equal(prepared.height, 128);
  assert.ok(prepared.foregroundFraction > 0 && prepared.foregroundFraction < 0.75);
  const pixels = await sharp(prepared.png).greyscale().raw().toBuffer();
  assert.deepEqual([...new Set(pixels)].sort((a, b) => a - b), [0, 255]);
  assert.equal(crypto.createHash('sha256').update(input).digest('hex'), hash);
});

test('traces actual paths with a transparent exterior and retained central hole', async () => {
  const result = await traceLogo(await ring());
  assert.ok(result.pathCount > 0);
  assert.ok(result.silhouetteOverlap >= 0.95);
  const { data, info } = await sharp(Buffer.from(result.svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 128);
  assert.equal(data[3], 0);
  assert.equal(data[(64 * 128 + 64) * 4 + 3], 0);
  assert.equal(data[(32 * 128 + 32) * 4 + 3], 255);
});

test('numeric silhouette overlap distinguishes matching and missing shapes', () => {
  assert.equal(overlap([1, 0, 1], [1, 0, 1]), 1);
  assert.equal(overlap([1, 0], [0, 1]), 0);
  assert.equal(overlap([1, 1, 0], [0, 1, 1]), 1 / 3);
  assert.throws(() => overlap([], []));
  assert.throws(() => overlap([1], [1, 0]));
});

test('rejects blank inputs and unsuitable foreground instead of tracing arbitrary noise', async () => {
  const blank = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#000000' } }).png().toBuffer();
  await assert.rejects(prepareLogo(blank), /foreground/);
  await assert.rejects(prepareLogo(Buffer.from('not an image')), /unsupported image format/i);
});

test('rejects embedded raster data, scripts, and external references in generated SVG', () => {
  for (const extra of ['<image href="data:image/png;base64,abc"/>', '<script/>', '<use href="https://example.com/a.svg"/>', '<foreignObject/>']) {
    assert.throws(() => checkGeneratedSvg(`<svg><path d="M0 0"/>${extra}</svg>`), /Unexpected SVG/);
  }
});
