import sharp from 'sharp';
import { optimize } from 'svgo';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGeneratedSvg } from './trace-logo.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const traceDirectory = path.join(repo, 'design/logo/traced');
const outputDirectory = path.join(repo, 'design/logo/final');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function optimizeTrace(svg) {
  checkGeneratedSvg(svg);
  const result = optimize(svg, {
    multipass: true,
    plugins: ['preset-default'],
  });
  if (result.error) throw new Error(`SVGO failed: ${result.error}`);
  checkGeneratedSvg(result.data);
  return result.data;
}

async function silhouette(svg, size) {
  if (!Number.isInteger(size) || size < 1 || size > 2048) throw new Error('Invalid raster size');
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: 4_000_000 })
    .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return Uint8Array.from({ length: info.width * info.height }, (_, index) => Number(data[index * 4 + 3] >= 128));
}

export async function rasterAgreement(before, after, sizes = [16, 512]) {
  const result = [];
  for (const size of sizes) {
    const left = await silhouette(before, size);
    const right = await silhouette(after, size);
    let intersection = 0, union = 0;
    for (let index = 0; index < left.length; index++) {
      if (left[index] && right[index]) intersection++;
      if (left[index] || right[index]) union++;
    }
    if (!union) throw new Error(`Empty logo silhouette at ${size}px`);
    const overlap = intersection / union;
    if (overlap < 0.98) throw new Error(`SVGO changed silhouette at ${size}px: ${overlap}`);
    result.push({ size, intersectionOverUnion: overlap, inkPixels: union });
  }
  return result;
}

async function saveLocal(file, bytes) {
  const destination = path.join(outputDirectory, file);
  try { await writeFile(destination, bytes, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (hash(await readFile(destination)) !== hash(bytes)) {
      throw new Error(`Existing local output differs; preserve/review before rerunning: ${file}`);
    }
  }
}

async function run() {
  const audit = JSON.parse(await readFile(path.join(repo, 'design/logo/source/manifest.json'), 'utf8'));
  const traceManifest = JSON.parse(await readFile(path.join(traceDirectory, 'manifest.json'), 'utf8'));
  if (traceManifest.sourceFile !== 'design/logo/source/fudo-logo-original' || traceManifest.trace.file !== 'fudo-traced-raw.svg') {
    throw new Error('Unexpected source or trace path; review inputs before proceeding');
  }
  const raw = await readFile(path.join(traceDirectory, traceManifest.trace.file));
  const auditedSource = audit.assets.find((asset) => asset.file === traceManifest.sourceFile);
  if (!auditedSource || hash(raw) !== traceManifest.trace.sha256 || traceManifest.sourceSha256 !== auditedSource.sha256) {
    throw new Error('Audited source or raw trace fingerprint changed; review inputs before proceeding');
  }
  const sourceSvg = raw.toString('utf8');
  const svg = optimizeTrace(sourceSvg);
  const renderChecks = await rasterAgreement(sourceSvg, svg);
  await mkdir(outputDirectory, { recursive: true });
  if (await realpath(outputDirectory) !== path.resolve(outputDirectory)) throw new Error('Review redirected output directory');
  await saveLocal('fudo-provisional.svg', Buffer.from(`${svg}\n`));
  const manifest = {
    schemaVersion: 1,
    stage: 'provisional-svgo-output',
    publicationAllowed: false,
    finalLogoApproved: false,
    sourceMaximumResolutionConfirmed: false,
    sourceSha256: traceManifest.sourceSha256,
    inputTraceSha256: hash(raw),
    outputSha256: hash(Buffer.from(`${svg}\n`)),
    package: { name: 'svgo', version: '4.1.0' },
    viewBoxPreserved: /\bviewBox\s*=/.test(svg),
    pathCount: checkGeneratedSvg(svg),
    inputBytes: raw.length,
    outputBytes: Buffer.byteLength(svg),
    renderChecks,
    limitations: [
      'This is a mechanically optimized black trace, not visually approved final artwork.',
      'The palette is a proposal and was not applied; no new lettering or geometry was invented.',
      'Maximum source resolution and publication/adaptation rights remain unconfirmed.',
    ],
  };
  await saveLocal('fudo-provisional-manifest.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
  console.log(JSON.stringify({ output: 'design/logo/final/fudo-provisional.svg', inputBytes: raw.length,
    outputBytes: manifest.outputBytes, pathCount: manifest.pathCount, renderChecks,
    publicationAllowed: false, finalLogoApproved: false }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
