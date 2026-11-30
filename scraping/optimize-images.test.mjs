import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { createVariants, targetWidths } from './optimize-images.mjs';

test('selects unique widths without upscaling and rejects invalid resource limits', () => {
  assert.deepEqual(targetWidths(500), [320, 500]);
  assert.deepEqual(targetWidths(100), [100]);
  assert.deepEqual(targetWidths(1440), [320, 640, 1280]);
  for (const widths of [[], [0], [-1], [12.5], [5000], Array(9).fill(320)]) {
    assert.throws(() => targetWidths(500, widths), /integer target widths/);
  }
});

test('creates decodable WebP/AVIF sizes with preserved aspect ratio and no source mutation', async () => {
  const input = await sharp({ create: { width: 120, height: 80, channels: 3, background: '#758e4f' } }).png().toBuffer();
  const hash = crypto.createHash('sha256').update(input).digest('hex');
  const result = await createVariants(input, { widths: [60, 120, 240] });
  assert.equal(result.variants.length, 4);
  for (const variant of result.variants) {
    const decoded = sharp(variant.data);
    const metadata = await decoded.metadata();
    assert.ok([60, 120].includes(metadata.width));
    assert.equal(metadata.height, metadata.width * 2 / 3);
    assert.equal(metadata.width, variant.width);
    assert.equal(metadata.height, variant.height);
    assert.equal(metadata.format, variant.format === 'avif' ? 'heif' : 'webp');
    if (variant.format === 'avif') assert.equal(metadata.compression, 'av1');
    assert.ok((await decoded.raw().toBuffer()).length > 0);
  }
  assert.equal(crypto.createHash('sha256').update(input).digest('hex'), hash);
});

test('applies EXIF orientation and strips source metadata from generated images', async () => {
  const input = await sharp({ create: { width: 40, height: 80, channels: 3, background: '#123456' } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const result = await createVariants(input, { widths: [50], formats: ['webp', 'avif'] });
  assert.equal(result.sourceWidth, 80);
  assert.equal(result.sourceHeight, 40);
  for (const variant of result.variants) {
    const metadata = await sharp(variant.data).metadata();
    assert.equal(metadata.width, 50);
    assert.equal(metadata.height, 25);
    assert.equal(metadata.orientation, undefined);
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.icc, undefined);
  }
});

test('rejects unsupported output formats and malformed input', async () => {
  await assert.rejects(createVariants(Buffer.from('not an image')), /unsupported image format/i);
  await assert.rejects(createVariants(Buffer.from('unused'), { formats: ['jpeg'] }), /Supported output formats/);
});
