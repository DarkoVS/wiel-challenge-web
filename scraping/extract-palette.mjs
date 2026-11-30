import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));

function rgb(hex) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) throw new Error('Expected a six-digit hexadecimal color');
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

export function luminance(hex) {
  const channels = rgb(hex).map((value) => {
    const normalized = value / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
  return (values[1] + 0.05) / (values[0] + 0.05);
}

function hueAndSaturation(hex) {
  const [r, g, b] = rgb(hex).map((value) => value / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let hue = 0;
  if (delta) {
    hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { hue, saturation: max ? delta / max : 0 };
}

// Counts opaque RGBA pixels in 16-level RGB buckets; transparent pixels are excluded.
export function colorBuckets(pixels) {
  if (!pixels.length || pixels.length % 4) throw new Error('Expected nonempty RGBA pixel data');
  const buckets = new Map();
  let opaquePixels = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const values = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = values.map((value) => value >> 4).join(',');
    const bucket = buckets.get(key) ?? { count: 0, sum: [0, 0, 0] };
    bucket.count++;
    values.forEach((value, channel) => { bucket.sum[channel] += value; });
    buckets.set(key, bucket);
    opaquePixels++;
  }
  if (!opaquePixels) throw new Error('No opaque pixels to sample');
  return [...buckets.values()].map((bucket) => ({
    hex: `#${bucket.sum.map((sum) => Math.round(sum / bucket.count).toString(16).padStart(2, '0')).join('')}`,
    pixelCount: bucket.count, fraction: bucket.count / opaquePixels,
  })).sort((a, b) => b.pixelCount - a.pixelCount || a.hex.localeCompare(b.hex));
}

function pick(profile, predicate, label) {
  const selected = profile?.colors.find((color) => predicate(color.hex));
  if (!selected) throw new Error(`No supported source candidate for ${label}; review manually`);
  return { hex: selected.hex, evidence: { sourceFile: profile.file, bucket: selected } };
}

export function proposePalette(profiles, website) {
  const logo = profiles.find((profile) => profile.kind === 'fudo-logo');
  const beer = profiles.find((profile) => profile.kind === 'beer-photo');
  const brand = pick(logo, (hex) => {
    const color = hueAndSaturation(hex);
    return color.hue >= 70 && color.hue <= 160 && color.saturation > 0.25 && luminance(hex) > 0.12;
  }, 'logo green');
  const background = pick(logo, (hex) => luminance(hex) < 0.02, 'logo background');
  const atmosphereAccent = pick(beer, (hex) => {
    const color = hueAndSaturation(hex);
    return color.hue >= 20 && color.hue <= 65 && color.saturation > 0.3 && luminance(hex) > 0.1;
  }, 'beer-photo warm accent');
  function themeColor(variable) {
    const hex = website.colors[variable];
    rgb(hex);
    return { hex, evidence: { source: 'configured Fudo theme CSS', selector: website.selector, variable } };
  }
  const colors = {
    brand, onBrand: background, background,
    surface: themeColor('--color-primary'),
    onSurface: themeColor('--color-primary--contrast'),
    text: themeColor('--color-background'),
    lightBackground: themeColor('--color-background'),
    onLight: themeColor('--color-text'),
    atmosphereAccent: { ...atmosphereAccent, usage: 'Decorative only; no text contrast claim.' },
  };
  const pairs = [['onBrand', 'brand'], ['text', 'background'], ['onSurface', 'surface'], ['onLight', 'lightBackground']];
  const contrastChecks = pairs.map(([foreground, backgroundRole]) => {
    const ratio = contrast(colors[foreground].hex, colors[backgroundRole].hex);
    return { foreground, background: backgroundRole, ratio, minimum: 4.5, passes: ratio >= 4.5 };
  });
  if (contrastChecks.some((check) => !check.passes)) throw new Error('Proposed normal-text contrast pair needs manual review');
  return { colors, contrastChecks };
}

async function extract() {
  const website = JSON.parse(await readFile(path.join(repo, 'design/brand/fudo-style-evidence.json'), 'utf8'));
  const instagram = JSON.parse(await readFile(path.join(repo, 'scraping/output/instagram/manifest.json'), 'utf8'));
  const inputs = [
    { file: 'design/logo/source/fudo-logo-original', kind: 'fudo-logo', sourceUrl: website.logoSourceUrl },
    ...instagram.assets.map((asset) => ({
      file: asset.file,
      kind: asset.file.includes('logo') ? 'instagram-logo' : asset.file.endsWith('/draft-beer.jpg') ? 'beer-photo' : 'atmosphere-photo',
      sourceUrl: asset.sourceProfile, sourcePostUrl: asset.sourcePostUrl, expectedSha256: asset.sha256,
    })),
  ];
  const profiles = [];
  for (const input of inputs) {
    // The manifest may identify only the five already audited local originals.
    if (!/^scraping\/output\/instagram\/[a-z0-9-]+\.jpg$/.test(input.file) &&
        !['design/logo/source/fudo-logo-original', 'design/logo/source/instagram-logo-150x150.jpg'].includes(input.file)) {
      throw new Error('Unexpected local palette source path');
    }
    const original = await readFile(path.join(repo, input.file));
    const hash = crypto.createHash('sha256').update(original).digest('hex');
    if (input.expectedSha256 && hash !== input.expectedSha256) throw new Error(`Audited source changed: ${input.file}`);
    const metadata = await sharp(original, { limitInputPixels: 40_000_000 }).metadata();
    const { data, info } = await sharp(original, { limitInputPixels: 40_000_000 }).rotate()
      .resize({ width: 128, height: 128, fit: 'inside', kernel: 'nearest', withoutEnlargement: true })
      .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    profiles.push({
      file: input.file, kind: input.kind, sourceUrl: input.sourceUrl,
      sourcePostUrl: input.sourcePostUrl ?? null, sourceSha256: hash,
      originalWidth: metadata.width, originalHeight: metadata.height,
      sampleWidth: info.width, sampleHeight: info.height, colors: colorBuckets(data),
      imagePublicationConfirmed: false,
    });
  }
  const proposal = proposePalette(profiles, website);
  const result = {
    schemaVersion: 1, status: 'proposed-for-design-review', officialBrandStandardConfirmed: false,
    extractionMethod: 'Local oriented sRGB RGBA sampling, maximum 128px, nearest-neighbor, opaque alpha >=128; 16-level RGB buckets represented by mean channel values.',
    sources: profiles.map((profile) => ({ ...profile, colors: profile.colors.slice(0, 12) })),
    websiteEvidenceFile: 'fudo-style-evidence.json', ...proposal,
    limitations: [
      'Representative bucket colors are sampled estimates, not a claim about official brand specifications.',
      'Semantic roles are a proposal for Phase 2 review, not exported production design tokens.',
      'Contrast checks apply only to the four listed normal-text pairs, not overall application accessibility.',
      'The warm photo accent is decorative; exact Instagram post URLs and image usage rights remain pending.',
      'No images, sampled raster copies, CSS, or public site assets are produced or published by this tool.',
    ],
  };
  await mkdir(path.join(repo, 'design/brand'), { recursive: true });
  await writeFile(path.join(repo, 'design/brand/palette.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify({ sources: profiles.length, colors: Object.fromEntries(Object.entries(proposal.colors).map(([key, value]) => [key, value.hex])), contrastChecks: proposal.contrastChecks }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  extract().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
