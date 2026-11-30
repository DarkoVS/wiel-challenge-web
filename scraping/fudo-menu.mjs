import https from 'node:https';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const menuUrl = 'https://menu.fu.do/holandeserrante';
const apiBase = 'https://integrations.fu.do/fudo/';
const imageHost = 'fudo-apps-storage.s3.sa-east-1.amazonaws.com';
const outputDir = fileURLToPath(new URL('./output/', import.meta.url));

// Only the menu's public endpoints and its product-image host are allowed.
export function request(url, headers = {}) {
  const target = new URL(url);
  if (target.protocol !== 'https:' || ![
    'menu.fu.do', 'integrations.fu.do', imageHost,
  ].includes(target.hostname) || target.username || target.password || target.port) {
    throw new Error(`Unsupported public source: ${target.origin}`);
  }
  return new Promise((resolve, reject) => {
    const req = https.get(target, {
      headers, timeout: 20_000, rejectUnauthorized: true,
    }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}: ${target.pathname}; stopping without retries or redirects`));
        return;
      }
      const chunks = [];
      let bytes = 0;
      res.on('data', (chunk) => {
        bytes += chunk.length;
        if (bytes > 20 * 1024 * 1024) {
          res.destroy(new Error('Public response exceeded 20 MiB'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('error', reject);
      res.on('end', () => resolve({
        body: Buffer.concat(chunks), contentType: res.headers['content-type'],
      }));
    });
    req.on('timeout', () => req.destroy(new Error('HTTPS request timed out')));
    req.on('error', reject);
  });
}

export function toMinorUnits(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid price: ${value}`);
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) throw new Error(`Price must have at most two decimal places: ${value}`);
  const cents = BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Price exceeds safe integer range');
  return Number(cents);
}

export function validateMenu(categories, products) {
  if (!Array.isArray(categories) || !categories.length || !Array.isArray(products) || !products.length) {
    throw new Error('Expected nonempty category and product lists');
  }
  for (const records of [categories, products]) {
    const ids = new Set();
    for (const record of records) {
      if (!Number.isSafeInteger(record.id) || record.id <= 0 || ids.has(record.id) ||
          typeof record.name !== 'string' || !record.name.trim()) {
        throw new Error('Invalid or duplicate record ID/name');
      }
      ids.add(record.id);
    }
  }
  const categoryIds = new Set(categories.map((item) => item.id));
  const productIds = new Set(products.map((item) => item.id));
  for (const item of products) {
    for (const field of ['price', 'priceDelivery', 'pricePickup']) toMinorUnits(item[field]);
    if (typeof item.sellAlone !== 'boolean' || typeof item.isAvailable !== 'boolean') {
      throw new Error(`Missing product flags: ${item.id}`);
    }
    if (item.description != null && typeof item.description !== 'string') {
      throw new Error(`Invalid description: ${item.id}`);
    }
    if (item.sellAlone && !categoryIds.has(item.productCategoryId)) {
      throw new Error(`Missing menu category: ${item.id}`);
    }
    for (const group of item.productGroups ?? []) {
      for (const option of group.productGroupProducts ?? []) {
        if (!productIds.has(option.productId)) throw new Error(`Missing option: ${option.productId}`);
        toMinorUnits(option.price);
      }
    }
  }
}

export function imageExtension(contentType, body) {
  const type = contentType?.split(';')[0].trim();
  // Fudo's image storage sometimes sends a generic binary content type.
  const binary = type === 'application/octet-stream';
  if ((binary || type === 'image/jpeg') && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) return 'jpg';
  if ((binary || type === 'image/png') && body.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if ((binary || type === 'image/webp') && body.toString('ascii', 0, 4) === 'RIFF' && body.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  throw new Error(`Unexpected image content: ${contentType}`);
}

async function fetchData(endpoint) {
  const url = `${apiBase}${endpoint}/?a=holandeserrante`;
  // This is the public restaurant slug, encoded exactly as the menu does; no login token.
  const response = await request(url, {
    'fudo-app': 'online-menu',
    'fudo-account-id': Buffer.from('holandeserrante').toString('base64'),
  });
  if (!response.contentType?.includes('application/json')) throw new Error('Expected public menu JSON');
  return JSON.parse(response.body.toString('utf8'));
}

async function collect() {
  const robots = (await request('https://menu.fu.do/robots.txt')).body.toString('utf8');
  // Stop for manual review if the currently empty disallow rules ever change.
  if (/^[ \t]*Disallow:[ \t]*\S+/im.test(robots.replace(/#.*$/gm, ''))) {
    throw new Error('robots.txt contains restrictions; review before collecting');
  }
  await request(menuUrl);
  const { account } = await fetchData('account');
  if (account?.settings?.countryCode !== 'ar') throw new Error('Review currency for changed country');
  const { productCategories: categories } = await fetchData('product-categories');
  const { products } = await fetchData('products');
  validateMenu(categories, products);
  const capturedAt = new Date().toISOString();
  await mkdir(path.join(outputDir, 'images'), { recursive: true });
  const records = [];
  for (const item of products) {
    let imageFile = null;
    if (item.image) {
      if (new URL(item.image).hostname !== imageHost) throw new Error('Review changed image host');
      const image = await request(item.image);
      imageFile = `images/${item.id}.${imageExtension(image.contentType, image.body)}`;
      await writeFile(path.join(outputDir, imageFile), image.body);
    }
    records.push({
      ...item,
      priceMinor: toMinorUnits(item.price),
      priceDeliveryMinor: toMinorUnits(item.priceDelivery),
      pricePickupMinor: toMinorUnits(item.pricePickup),
      imageFile,
    });
  }
  const dataset = {
    schemaVersion: 1, sourceUrl: menuUrl, capturedAt,
    endpoints: ['product-categories', 'products'].map((name) => `${apiBase}${name}/?a=holandeserrante`),
    restaurant: { name: account.name, countryCode: 'ar', currency: 'ARS' },
    notes: [
      'Original Fudo fields retained; price/priceDelivery/pricePickup and option prices use major currency units.',
      'Added *Minor fields are integer centavos. Option prices belong to each group and can differ from product prices.',
      'sellAlone=false records are options; their category may be absent from the public categories list.',
      'Missing descriptions/images remain missing. No translations or content were invented.',
    ],
    categories, products: records,
  };
  await writeFile(path.join(outputDir, 'fudo-menu.json'), `${JSON.stringify(dataset, null, 2)}\n`);
  console.log(`Saved ${categories.length} categories, ${products.length} records, ${records.filter((p) => p.imageFile).length} images.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  collect().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
