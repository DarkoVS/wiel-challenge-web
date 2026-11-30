import sharp from 'sharp';
import { readFile, writeFile, mkdir, realpath } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = path.join(repo, 'scraping/output/optimized');
const defaultWidths = [320, 640, 1280];
const defaultFormats = ['webp', 'avif'];
const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');

export function targetWidths(originalWidth, widths = defaultWidths) {
  if (!Number.isSafeInteger(originalWidth) || originalWidth < 1 ||
      !Array.isArray(widths) || widths.length < 1 || widths.length > 8 ||
      widths.some((width) => !Number.isSafeInteger(width) || width < 1 || width > 4096)) {
    throw new Error('Expected 1-8 integer target widths between 1 and 4096');
  }
  return [...new Set(widths.map((width) => Math.min(width, originalWidth)))].sort((a, b) => a - b);
}

// Returns new buffers only; callers retain the original without modification.
export async function createVariants(input, { widths = defaultWidths, formats = defaultFormats } = {}) {
  if (!Array.isArray(formats) || !formats.length || formats.length > 2 ||
      formats.some((format) => !defaultFormats.includes(format))) {
    throw new Error('Supported output formats are webp and avif');
  }
  const options = { limitInputPixels: 40_000_000, animated: false };
  const metadata = await sharp(input, options).metadata();
  if (!['jpeg', 'png', 'webp', 'heif'].includes(metadata.format) || (metadata.pages ?? 1) !== 1) {
    throw new Error('Expected a single-frame JPEG, PNG, WebP, or AVIF input');
  }
  const sourceWidth = metadata.autoOrient?.width ?? metadata.width;
  const sourceHeight = metadata.autoOrient?.height ?? metadata.height;
  const variants = [];
  for (const width of targetWidths(sourceWidth, widths)) {
    for (const format of new Set(formats)) {
      let pipeline = sharp(input, options).rotate().resize({ width, withoutEnlargement: true });
      pipeline = format === 'webp'
        ? pipeline.webp({ quality: 80, effort: 4 })
        : pipeline.avif({ quality: 50, effort: 2 });
      // Sharp strips source EXIF/GPS and other metadata unless explicitly retained.
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      variants.push({ format, width: info.width, height: info.height, data });
    }
  }
  return { sourceWidth, sourceHeight, variants };
}

async function readLocalAsset(file) {
  const absolute = path.join(repo, file);
  const resolved = await realpath(absolute);
  const relative = path.relative(await realpath(repo), resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Source is outside the repository: ${file}`);
  }
  return readFile(resolved);
}

async function collectSources() {
  const menu = JSON.parse(await readFile(path.join(repo, 'scraping/output/fudo-menu.json'), 'utf8'));
  const instagram = JSON.parse(await readFile(path.join(repo, 'scraping/output/instagram/manifest.json'), 'utf8'));
  const sources = [];
  const skipped = [];
  const keys = new Set();
  for (const item of menu.products) {
    if (!item.imageFile) continue;
    if (!Number.isSafeInteger(item.id) || item.id < 1 ||
        !new RegExp(`^images/${item.id}\\.(jpg|png|webp)$`).test(item.imageFile)) {
      throw new Error('Invalid menu image path');
    }
    const key = `menu-${item.id}`;
    if (keys.has(key)) throw new Error(`Duplicate source key: ${key}`);
    keys.add(key);
    const file = `scraping/output/${item.imageFile}`;
    sources.push({ key, file, data: await readLocalAsset(file) });
  }
  for (const asset of instagram.assets) {
    // Logo processing belongs to the LOGO tasks, not photo optimization.
    if (asset.file === 'design/logo/source/instagram-logo-150x150.jpg') continue;
    const match = /^scraping\/output\/instagram\/([a-z0-9-]+)\.jpg$/.exec(asset.file);
    if (!match) throw new Error('Invalid Instagram photo path');
    const key = `instagram-${match[1]}`;
    if (keys.has(key)) throw new Error(`Duplicate source key: ${key}`);
    keys.add(key);
    let data;
    try { data = await readLocalAsset(asset.file); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      skipped.push({ source: asset.file, reason: 'Local original is not present in this checkout; no download attempted.' });
      continue;
    }
    if (sha256(data) !== asset.sha256) throw new Error(`Instagram original differs from audited source: ${asset.file}`);
    sources.push({ key, file: asset.file, data });
  }
  if (!sources.length) throw new Error('No local source images found');
  return { sources, skipped };
}

async function optimize() {
  const { sources, skipped } = await collectSources();
  await mkdir(outputDirectory, { recursive: true });
  // Reject a redirected output directory instead of writing outside this local folder.
  if (await realpath(outputDirectory) !== path.resolve(outputDirectory)) {
    throw new Error('Review redirected output directory before writing');
  }
  const assets = [];
  for (const source of sources) {
    const originalHash = sha256(source.data);
    const result = await createVariants(source.data);
    const variants = [];
    for (const variant of result.variants) {
      const file = `${source.key}-${variant.width}.${variant.format}`;
      const destination = path.join(outputDirectory, file);
      // Exclusive creation protects an existing local run from accidental replacement.
      try { await writeFile(destination, variant.data, { flag: 'wx' }); } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        if (sha256(await readFile(destination)) !== sha256(variant.data)) {
          throw new Error(`Existing output differs; preserve/review it before rerunning: ${file}`);
        }
      }
      variants.push({
        file, format: variant.format, width: variant.width, height: variant.height,
        bytes: variant.data.length, sha256: sha256(variant.data),
        smallerThanSource: variant.data.length < source.data.length,
      });
    }
    if (sha256(await readLocalAsset(source.file)) !== originalHash) throw new Error(`Source changed during optimization: ${source.file}`);
    assets.push({
      source: source.file, sourceSha256: originalHash, sourceBytes: source.data.length,
      sourceWidth: result.sourceWidth, sourceHeight: result.sourceHeight,
      publicationAllowed: false, variants,
    });
    console.log(`Processed ${source.key}: ${variants.length} local variants.`);
  }
  const manifest = {
    schemaVersion: 1, sharpVersion: sharp.versions.sharp, requestedWidths: defaultWidths,
    formats: defaultFormats, publicationAllowed: false,
    policy: 'Local research derivatives only. No usage-rights grant, upload, or public image-path activation.',
    assets, skipped,
  };
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Saved ${assets.reduce((sum, asset) => sum + asset.variants.length, 0)} variants from ${assets.length} sources; all originals preserved.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  optimize().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
