import test from 'node:test';
import assert from 'node:assert/strict';
import { optimizeTrace, rasterAgreement } from './polish-logo.mjs';

const fixture = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path fill="#000000" d="M8 8h48v48H8z"/></svg>';

test('SVGO keeps a path-only SVG and its viewBox', () => {
  const result = optimizeTrace(fixture);
  assert.match(result, /viewBox=/);
  assert.match(result, /<path\b/);
  assert.doesNotMatch(result, /<script\b|<image\b/);
});

test('optimized shape matches its input at 16px and 512px', async () => {
  const result = optimizeTrace(fixture);
  const checks = await rasterAgreement(fixture, result);
  assert.deepEqual(checks.map(({ size }) => size), [16, 512]);
  assert.ok(checks.every(({ intersectionOverUnion }) => intersectionOverUnion >= 0.98));
});

test('rejects malformed, empty, and resource-bearing SVGs', async () => {
  assert.throws(() => optimizeTrace('<svg/>'));
  assert.throws(() => optimizeTrace('<svg><path d="M0 0"/><image href="https://example.com/x.png"/></svg>'));
  await assert.rejects(rasterAgreement(fixture, fixture, [0]), /Invalid raster size/);
});
