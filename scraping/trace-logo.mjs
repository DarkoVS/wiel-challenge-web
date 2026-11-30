import sharp from 'sharp';
import { vectorize, ColorMode, Hierarchical, PathSimplifyMode } from '@neplex/vectorizer';
import { readFile, writeFile, mkdir, realpath } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const sourceFile = 'design/logo/source/fudo-logo-original';
const outputDirectory = path.join(repo, 'design/logo/traced');
const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const config = Object.freeze({
  colorMode: ColorMode.Binary, hierarchical: Hierarchical.Stacked,
  filterSpeckle: 2, colorPrecision: 6, layerDifference: 5,
  mode: PathSimplifyMode.None, cornerThreshold: 60, lengthThreshold: 4,
  maxIterations: 2, spliceThreshold: 45, pathPrecision: 3,
});

export function overlap(expected, actual) {
  if (!expected.length || expected.length !== actual.length) throw new Error('Mask dimensions must match');
  let intersection = 0, union = 0;
  for (let i = 0; i < expected.length; i++) {
    if (expected[i] && actual[i]) intersection++;
    if (expected[i] || actual[i]) union++;
  }
  if (!union) throw new Error('Cannot compare empty silhouettes');
  return intersection / union;
}

// Limited check for this generated path-only output, not a general SVG sanitizer.
export function checkGeneratedSvg(svg) {
  if (typeof svg !== 'string' || svg.length > 1_000_000 || !/<svg\b/.test(svg) || !/<path\b/.test(svg) ||
      /<(?:script|foreignObject|image|use|iframe|object|embed)\b|(?:href|on[a-z]+)\s*=|url\s*\(|<!DOCTYPE|<!ENTITY/i.test(svg)) {
    throw new Error('Unexpected SVG content or resource reference');
  }
  return (svg.match(/<path\b/g) ?? []).length;
}

export async function prepareLogo(input) {
  const { data, info } = await sharp(input, { limitInputPixels: 4_000_000 }).rotate()
    .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.alloc(info.width * info.height, 255);
  let foreground = 0;
  for (let i = 0; i < mask.length; i++) {
    const [r, g, b, alpha] = data.subarray(i * 4, i * 4 + 4);
    if (alpha >= 128 && g >= 60 && g > r + 12 && g > b + 12) {
      mask[i] = 0;
      foreground++;
    }
  }
  const fraction = foreground / mask.length;
  if (fraction < 0.005 || fraction > 0.75) throw new Error('Review missing or excessive green foreground');
  const scale = Math.min(2, 2048 / info.width, 2048 / info.height);
  const width = Math.round(info.width * scale), height = Math.round(info.height * scale);
  const png = await sharp(mask, { raw: { width: info.width, height: info.height, channels: 1 } })
    .resize({ width, height, fit: 'fill', kernel: 'lanczos3' }).threshold(128).png().toBuffer();
  return { png, sourceWidth: info.width, sourceHeight: info.height, width, height, foregroundFraction: fraction };
}

export async function traceLogo(input) {
  const prepared = await prepareLogo(input);
  const svg = await vectorize(prepared.png, config);
  const pathCount = checkGeneratedSvg(svg);
  const expected = await sharp(prepared.png).greyscale().raw().toBuffer();
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: 4_000_000 })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== prepared.width || info.height !== prepared.height) throw new Error('Trace dimensions changed');
  const expectedInk = Uint8Array.from(expected, (value) => Number(value < 128));
  const actualInk = Uint8Array.from(expected, (_, i) => Number(data[i * 4 + 3] >= 128));
  const silhouetteOverlap = overlap(expectedInk, actualInk);
  if (silhouetteOverlap < 0.95) throw new Error(`Trace silhouette needs review: overlap ${silhouetteOverlap}`);
  return { ...prepared, svg, pathCount, silhouetteOverlap };
}

async function saveLocal(file, bytes) {
  const destination = path.join(outputDirectory, file);
  try { await writeFile(destination, bytes, { flag: 'wx' }); } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (sha256(await readFile(destination)) !== sha256(bytes)) {
      throw new Error(`Existing local output differs; preserve/review before rerunning: ${file}`);
    }
  }
}

async function run() {
  const audit = JSON.parse(await readFile(path.join(repo, 'design/logo/source/manifest.json'), 'utf8'));
  if (audit.selectedLocalWorkingSource !== sourceFile) throw new Error('Review changed working source before tracing');
  const source = audit.assets.find((asset) => asset.file === sourceFile);
  const input = await readFile(path.join(repo, sourceFile));
  if (!source || sha256(input) !== source.sha256) throw new Error('Logo source differs from audited original');
  const result = await traceLogo(input);
  await mkdir(outputDirectory, { recursive: true });
  if (await realpath(outputDirectory) !== path.resolve(outputDirectory)) throw new Error('Review redirected output directory');
  await saveLocal('fudo-prepared.png', result.png);
  await saveLocal('fudo-traced-raw.svg', Buffer.from(result.svg));
  if (sha256(await readFile(path.join(repo, sourceFile))) !== source.sha256) throw new Error('Original changed during tracing');
  const manifest = {
    schemaVersion: 1, publicationAllowed: false, finalLogoApproved: false,
    sourceFile, sourceSha256: source.sha256,
    sourceMaximumResolutionConfirmed: source.maximumAvailableResolutionConfirmed,
    sourceWidth: result.sourceWidth, sourceHeight: result.sourceHeight,
    preprocessing: { method: 'Green foreground segmentation, 2x capped at 2048px, Lanczos3 resize, binary threshold 128',
      greenMinimum: 60, greenChannelMargin: 12, alphaMinimum: 128, foregroundFraction: result.foregroundFraction },
    tracer: { package: '@neplex/vectorizer', version: '0.1.0', engine: 'VTracer', config },
    prepared: { file: 'fudo-prepared.png', width: result.width, height: result.height, sha256: sha256(result.png) },
    trace: { file: 'fudo-traced-raw.svg', bytes: Buffer.byteLength(result.svg), sha256: sha256(Buffer.from(result.svg)),
      pathCount: result.pathCount, silhouetteOverlap: result.silhouetteOverlap, minimumOverlap: 0.95 },
    limitations: ['Raw monochrome trace only; no brand recoloring, manual polish, SVGO, variants, or public assets.',
      'Upscaling prepares contours; it does not create a higher-resolution original or confirm design quality.',
      'Maximum-resolution sourcing, visual/design review, and publication/adaptation rights remain unresolved.'],
  };
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(JSON.stringify({ width: result.width, height: result.height, paths: result.pathCount,
    svgBytes: Buffer.byteLength(result.svg), silhouetteOverlap: result.silhouetteOverlap, publicationAllowed: false }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
