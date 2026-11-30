import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const sources = [
  'scraping/output/instagram/dj.jpg',
  'scraping/output/instagram/draft-beer.jpg',
  'scraping/output/instagram/outside-group.jpg',
  'scraping/output/instagram/terrace-2.jpg',
  'design/logo/source/instagram-logo-150x150.jpg',
];

export function jpegDimensions(data) {
  if (data[0] !== 0xff || data[1] !== 0xd8 || data.at(-2) !== 0xff || data.at(-1) !== 0xd9) {
    throw new Error('Expected JPEG start and end markers');
  }
  let offset = 2;
  while (offset + 4 <= data.length) {
    if (data[offset++] !== 0xff) throw new Error('Invalid JPEG marker');
    while (data[offset] === 0xff) offset++;
    const marker = data[offset++];
    if (marker === 0xda || marker === 0xd9) break;
    const size = data.readUInt16BE(offset);
    if (size < 2 || offset + size > data.length) throw new Error('Truncated JPEG segment');
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (size < 8) throw new Error('Invalid JPEG frame');
      const height = data.readUInt16BE(offset + 3);
      const width = data.readUInt16BE(offset + 5);
      if (!height || !width) throw new Error('Empty JPEG dimensions');
      return { width, height };
    }
    offset += size;
  }
  throw new Error('JPEG dimensions not found');
}

export async function auditInstagram() {
  const assets = [];
  for (const file of sources) {
    const bytes = await fs.readFile(path.join(repo, file));
    assets.push({
      file, ...jpegDimensions(bytes), bytes: bytes.length,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
      sourceProfile: 'https://www.instagram.com/holandeserrantebar/',
      sourcePostUrl: null,
      sourcePrecision: file.includes('logo') ? 'profile-picture' : 'profile-only; exact post URL missing',
      collectionDate: '2026-11-30',
      usageRights: { publicationConfirmed: false, adaptationConfirmed: false, evidence: null },
    });
  }
  return {
    schemaVersion: 1,
    verification: 'JPEG start/end markers, frame dimensions, and file hashes checked. This script does not decode image pixels or verify usage rights.',
    publicationAllowed: false,
    assets,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const manifest = await auditInstagram();
    await fs.writeFile(path.join(repo, 'scraping/output/instagram/manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`Audited ${manifest.assets.length} assets. Publication remains blocked.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
