import { readFile, writeFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toMinorUnits, validateMenu } from './fudo-menu.mjs';

const inputUrl = new URL('./output/fudo-menu.json', import.meta.url);
const googleUrl = new URL('./output/google-business.json', import.meta.url);
const outputUrl = new URL('./output/menu-seed.json', import.meta.url);

function integer(value, label, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) throw new Error(`Invalid ${label}`);
  return value;
}

function text(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing ${label}`);
  return value;
}

function textFingerprint(bytes) {
  return crypto.createHash('sha256').update(bytes.toString('utf8').replaceAll('\r\n', '\n')).digest('hex');
}

function checkedPrice(item, field) {
  const cents = toMinorUnits(item[field]);
  if (item[`${field}Minor`] !== cents) {
    throw new Error(`Source price mismatch for product ${item.id}: ${field}`);
  }
  return cents;
}

function optionGroups(item) {
  if (!Array.isArray(item.productGroups)) throw new Error(`Invalid groups: ${item.id}`);
  const groupIds = new Set();
  return item.productGroups.map((group) => {
    integer(group.id, 'group ID', 1);
    if (groupIds.has(group.id)) throw new Error(`Duplicate group: ${group.id}`);
    groupIds.add(group.id);
    const minQuantity = integer(group.minQuantity, 'minimum group quantity');
    const maxQuantity = integer(group.maxQuantity, 'maximum group quantity', 1);
    if (minQuantity > maxQuantity) throw new Error(`Invalid group bounds: ${group.id}`);
    if (group.priceAggregation !== 'SUM') throw new Error(`Unsupported price aggregation: ${group.priceAggregation}`);
    if (!Array.isArray(group.productGroupProducts) || !group.productGroupProducts.length) {
      throw new Error(`Empty option group: ${group.id}`);
    }
    const choiceIds = new Set();
    const choices = group.productGroupProducts.map((choice) => {
      if (choiceIds.has(choice.productId)) throw new Error(`Duplicate option: ${choice.productId}`);
      choiceIds.add(choice.productId);
      return {
        productSourceId: choice.productId,
        maxQuantity: integer(choice.maxQuantity, 'maximum option quantity', 1),
        surchargeMinor: toMinorUnits(choice.price),
      };
    });
    return {
      sourceId: group.id,
      name: { es: text(group.name, 'group name'), en: null },
      title: { es: group.title ?? null, en: null },
      minQuantity, maxQuantity, priceAggregation: group.priceAggregation, choices,
    };
  });
}

export function buildGoogleObservation(googleBytes) {
  const observation = JSON.parse(googleBytes.toString('utf8'));
  const source = observation.source;
  const date = source?.observedOn;
  const timestamp = typeof date === 'string' ? Date.parse(`${date}T00:00:00Z`) : NaN;
  if (observation.schemaVersion !== 1 || source?.platform !== 'Google Maps' ||
      source.observationMethod !== 'manual-user-observation' ||
      source.independentlyVerifiedByAgent !== false || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid Google observation provenance/date');
  }
  const url = new URL(source.url);
  if (url.protocol !== 'https:' || url.hostname !== 'maps.app.goo.gl' ||
      !/^\/[A-Za-z0-9]+$/.test(url.pathname) || url.username || url.password ||
      url.port || url.search || url.hash) throw new Error('Invalid Google Maps source URL');
  const aggregate = observation.aggregateRating;
  if (aggregate?.scale !== 5 || typeof aggregate.value !== 'number' ||
      !Number.isFinite(aggregate.value) || aggregate.value < 0 || aggregate.value > 5) {
    throw new Error('Invalid Google rating');
  }
  integer(aggregate.reviewCount, 'Google review count');
  if (observation.reviews?.collectionStatus !== 'pending' ||
      observation.reviews.reusePermissionStatus !== 'pending' ||
      !Array.isArray(observation.reviews.items) || observation.reviews.items.length !== 0) {
    throw new Error('Individual reviews and reuse permissions must remain pending in this observation schema');
  }
  return {
    verificationStatus: 'user-observed',
    business: text(observation.business, 'Google business name'),
    rating: aggregate.value, ratingScale: aggregate.scale, count: aggregate.reviewCount,
    source: {
      ...source, file: 'google-business.json',
      sha256: textFingerprint(googleBytes), sha256TextEncoding: 'utf8-lf',
    },
    individualReviewStatus: 'pending', reusePermissionStatus: 'pending', items: [],
  };
}

// Pure conversion: no requests, database connection, or image reads/writes.
export function buildSeedData(sourceBytes, googleBytes = null) {
  const source = JSON.parse(sourceBytes.toString('utf8'));
  if (source.schemaVersion !== 1 || source.sourceUrl !== 'https://menu.fu.do/holandeserrante' ||
      !Number.isFinite(Date.parse(source.capturedAt))) {
    throw new Error('Invalid source provenance');
  }
  if (source.restaurant?.currency !== 'ARS' || source.restaurant.countryCode !== 'ar') {
    throw new Error('Review changed source currency/country');
  }
  validateMenu(source.categories, source.products);
  const categoryIds = new Set(source.categories.map((item) => item.id));
  const categories = source.categories.map((category) => {
    if (category.parentId !== null && !categoryIds.has(category.parentId)) {
      throw new Error(`Missing parent category: ${category.id}`);
    }
    return {
      sourceId: category.id, parentSourceId: category.parentId,
      name: { es: category.name, en: null },
      position: integer(category.position, 'category position'),
    };
  });
  const products = source.products.map((item) => {
    integer(item.productCategoryId, 'source category ID', 1);
    let sourceImage = null;
    if (item.image != null) {
      const url = new URL(item.image);
      if (url.protocol !== 'https:' || url.hostname !== 'fudo-apps-storage.s3.sa-east-1.amazonaws.com' ||
          url.username || url.password || url.port ||
          !new RegExp(`^images/${item.id}\\.(jpg|png|webp)$`).test(item.imageFile)) {
        throw new Error(`Invalid image provenance: ${item.id}`);
      }
      sourceImage = { url: item.image, file: item.imageFile, publicationConfirmed: false };
    } else if (item.imageFile != null) {
      throw new Error(`Image file without source URL: ${item.id}`);
    }
    return {
      sourceId: item.id,
      sourceCategoryId: item.productCategoryId,
      categorySourceId: categoryIds.has(item.productCategoryId) ? item.productCategoryId : null,
      sellAlone: item.sellAlone,
      name: { es: item.name, en: null },
      description: { es: item.description ?? null, en: null },
      position: integer(item.position, 'product position'),
      availableAtCapture: item.isAvailable,
      prices: {
        currency: source.restaurant.currency,
        baseMinor: checkedPrice(item, 'price'),
        deliveryMinor: checkedPrice(item, 'priceDelivery'),
        pickupMinor: checkedPrice(item, 'pricePickup'),
      },
      optionGroups: optionGroups(item),
      imagePath: null,
      sourceImage,
    };
  });
  return {
    schemaVersion: 1,
    source: {
      file: 'fudo-menu.json', url: source.sourceUrl, capturedAt: source.capturedAt,
      sha256: textFingerprint(sourceBytes), sha256TextEncoding: 'utf8-lf',
    },
    restaurant: { name: text(source.restaurant.name, 'restaurant name'), currency: 'ARS', countryCode: 'ar' },
    categories, products,
    reviews: googleBytes === null
      ? { verificationStatus: 'not-verified', rating: null, count: null, items: [] }
      : buildGoogleObservation(googleBytes),
    unresolvedCategorySourceIds: [...new Set(products.filter((item) => item.categorySourceId === null).map((item) => item.sourceCategoryId))],
    limitations: [
      'Database loading is not implemented: the Phase 3 backend/schema and API-06 importer are pending.',
      'English translations, missing descriptions, and the unpublished option category are not invented.',
      'Option surcharges belong to the product group and must not be replaced by the referenced product base price.',
      'Availability is historical; stock values were not imported as live inventory.',
      'Image paths remain null pending usage-rights confirmation. Source image references are provenance only, never a rendering fallback.',
      googleBytes === null
        ? 'DAT-03 Google aggregate data was not supplied; null is not a zero rating or zero reviews.'
        : 'Google aggregate data is a dated manual observation by the user, not an independent agent verification or a live value. Individual reviews and reuse permissions remain pending.',
    ],
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const seed = buildSeedData(await readFile(inputUrl), await readFile(googleUrl));
    await writeFile(outputUrl, `${JSON.stringify(seed, null, 2)}\n`);
    console.log(`Prepared ${seed.categories.length} categories and ${seed.products.length} product/option records; no database or images changed.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
