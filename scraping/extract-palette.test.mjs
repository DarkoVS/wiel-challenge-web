import test from 'node:test';
import assert from 'node:assert/strict';
import { colorBuckets, luminance, contrast, proposePalette } from './extract-palette.mjs';

test('contrast matches known endpoints and the normal-text threshold is not rounded up', () => {
  assert.equal(luminance('#000000'), 0);
  assert.equal(luminance('#ffffff'), 1);
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#ffffff', '#000000'), 21);
  assert.ok(contrast('#777777', '#ffffff') < 4.5);
  assert.throws(() => contrast('#fff', '#000000'), /six-digit/);
});

test('pixel buckets count visible colors and exclude transparent backgrounds', () => {
  const colors = colorBuckets(Buffer.from([
    10, 10, 10, 255, 12, 12, 12, 255,
    128, 192, 64, 255, 255, 0, 0, 0,
  ]));
  assert.equal(colors.length, 2);
  assert.equal(colors[0].hex, '#0b0b0b');
  assert.equal(colors[0].pixelCount, 2);
  assert.equal(colors[0].fraction, 2 / 3);
  assert.ok(!colors.some((color) => color.hex === '#ff0000'));
  assert.throws(() => colorBuckets(Buffer.from([0, 0, 0, 0])), /No opaque pixels/);
  assert.throws(() => colorBuckets(Buffer.from([1, 2, 3])), /RGBA/);
});

const profiles = [
  { kind: 'fudo-logo', file: 'logo', colors: [
    { hex: '#0b0b0b', pixelCount: 80, fraction: 0.8 },
    { hex: '#88c34c', pixelCount: 20, fraction: 0.2 },
  ] },
  { kind: 'beer-photo', file: 'beer', colors: [{ hex: '#bf954f', pixelCount: 30, fraction: 0.3 }] },
];
const website = { selector: '[data-appearance-color-palette=grey]', colors: {
  '--color-primary': '#2f2e2c', '--color-primary--contrast': '#ffffff',
  '--color-background': '#f4f7f5', '--color-text': '#474747',
} };

test('proposes traceable roles from logo/photo/theme evidence with passing text pairs', () => {
  const result = proposePalette(profiles, website);
  assert.equal(result.colors.brand.hex, '#88c34c');
  assert.equal(result.colors.brand.evidence.sourceFile, 'logo');
  assert.equal(result.colors.atmosphereAccent.evidence.sourceFile, 'beer');
  assert.equal(result.colors.surface.evidence.variable, '--color-primary');
  assert.equal(result.contrastChecks.length, 4);
  assert.ok(result.contrastChecks.every((pair) => pair.passes && pair.ratio >= 4.5));
});

test('fails for missing evidence or inaccessible proposed text pairs instead of inventing colors', () => {
  assert.throws(() => proposePalette([], website), /source candidate/);
  assert.throws(() => proposePalette(profiles.filter((profile) => profile.kind !== 'beer-photo'), website), /source candidate/);
  const badTheme = structuredClone(website);
  badTheme.colors['--color-primary--contrast'] = '#2f2e2c';
  assert.throws(() => proposePalette(profiles, badTheme), /contrast pair/);
});
