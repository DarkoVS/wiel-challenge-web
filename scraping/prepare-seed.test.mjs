import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import { buildGoogleObservation, buildSeedData } from './prepare-seed.mjs';

const sourceUrl = new URL('./output/fudo-menu.json', import.meta.url);
const original = JSON.parse(await readFile(sourceUrl, 'utf8'));
const googleBytes = await readFile(new URL('./output/google-business.json', import.meta.url));
function convert(change = () => {}) {
  const source = structuredClone(original);
  change(source);
  return buildSeedData(Buffer.from(JSON.stringify(source)));
}

test('preserves all source identities and Spanish text without inventing translations or categories', () => {
  const seed = convert();
  assert.deepEqual(seed.products.map((item) => item.sourceId), original.products.map((item) => item.id));
  assert.deepEqual(seed.categories.map((item) => item.sourceId), original.categories.map((item) => item.id));
  assert.equal(seed.products.filter((item) => item.sellAlone).length, 30);
  const options = seed.products.filter((item) => !item.sellAlone);
  assert.equal(options.length, 4);
  assert.deepEqual(seed.unresolvedCategorySourceIds, [47]);
  assert.ok(options.every((item) => item.categorySourceId === null && item.sourceCategoryId === 47));
  seed.products.forEach((item, index) => {
    assert.deepEqual(item.name, { es: original.products[index].name, en: null });
    assert.deepEqual(item.description, { es: original.products[index].description ?? null, en: null });
  });
});

test('converts amounts exactly and preserves zero-priced choices separately from their base prices', () => {
  const seed = convert((source) => {
    source.products[0].price = 0.29;
    source.products[0].priceMinor = 29;
  });
  assert.equal(seed.products[0].prices.baseMinor, 29);
  assert.equal(seed.products[0].prices.deliveryMinor, original.products[0].priceDeliveryMinor);
  const choice = seed.products[0].optionGroups[0].choices.find((item) => item.productSourceId === 339);
  assert.equal(choice.surchargeMinor, 0);
  assert.equal(seed.products.find((item) => item.sourceId === 339).prices.baseMinor, 250000);
  assert.equal(seed.products[0].optionGroups[0].choices.find((item) => item.productSourceId === 1212).surchargeMinor, 450000);
});

test('rejects duplicate IDs, broken relationships, and inconsistent or invalid money', () => {
  assert.throws(() => convert((source) => { source.products[1].id = source.products[0].id; }), /duplicate/);
  assert.throws(() => convert((source) => { source.products[0].productCategoryId = 999; }), /Missing menu category/);
  assert.throws(() => convert((source) => { source.categories[0].parentId = 999; }), /Missing parent/);
  assert.throws(() => convert((source) => { source.products[0].priceMinor++; }), /Source price mismatch/);
  assert.throws(() => convert((source) => { source.products[0].price = -1; }), /Invalid price/);
  assert.throws(() => convert((source) => { source.products[0].price = 1.001; }), /decimal places/);
  assert.throws(() => convert((source) => { source.products[0].productGroups[0].productGroupProducts[0].productId = 999; }), /Missing option/);
});

test('rejects ambiguous option groups instead of silently changing selection or pricing rules', () => {
  assert.throws(() => convert((source) => { source.products[0].productGroups[0].minQuantity = 2; }), /bounds/);
  assert.throws(() => convert((source) => { source.products[0].productGroups[0].priceAggregation = 'MAX'; }), /Unsupported price aggregation/);
  assert.throws(() => convert((source) => { source.products[0].productGroups.push(source.products[0].productGroups[0]); }), /Duplicate group/);
  assert.throws(() => convert((source) => { const group = source.products[0].productGroups[0]; group.productGroupProducts.push(group.productGroupProducts[0]); }), /Duplicate option/);
});

test('keeps image publication disabled and reviews explicitly unverified', () => {
  const seed = convert();
  assert.ok(seed.products.every((item) => item.imagePath === null));
  assert.ok(seed.products.filter((item) => item.sourceImage).every((item) => item.sourceImage.publicationConfirmed === false));
  assert.deepEqual(seed.reviews, { verificationStatus: 'not-verified', rating: null, count: null, items: [] });
  assert.throws(() => convert((source) => { source.products[0].imageFile = '../secret.jpg'; }), /Invalid image provenance/);
  assert.throws(() => convert((source) => { source.products[0].image = 'http://example.com/image.jpg'; }), /Invalid image provenance/);
});

test('rejects unrecognized source provenance and currency', () => {
  assert.throws(() => convert((source) => { source.schemaVersion = 2; }), /provenance/);
  assert.throws(() => convert((source) => { source.capturedAt = 'invalid'; }), /provenance/);
  assert.throws(() => convert((source) => { source.restaurant.currency = 'USD'; }), /currency/);
});

test('saved seed JSON is reproducible from its unchanged raw source', async () => {
  const bytes = await readFile(sourceUrl);
  const saved = JSON.parse(await readFile(new URL('./output/menu-seed.json', import.meta.url), 'utf8'));
  assert.deepEqual(saved, buildSeedData(bytes, googleBytes));
  assert.equal(saved.source.sha256, crypto.createHash('sha256').update(bytes.toString('utf8').replaceAll('\r\n', '\n')).digest('hex'));
  assert.equal(saved.source.sha256TextEncoding, 'utf8-lf');
});

test('imports the exact dated user observation without claiming independent verification', () => {
  const aggregate = buildGoogleObservation(googleBytes);
  assert.equal(aggregate.business, 'Holandés Errante Bar');
  assert.equal(aggregate.rating, 4.5);
  assert.equal(aggregate.ratingScale, 5);
  assert.equal(aggregate.count, 3165);
  assert.equal(aggregate.verificationStatus, 'user-observed');
  assert.equal(aggregate.source.url, 'https://maps.app.goo.gl/c6UShGBzMUcmyoVEA');
  assert.equal(aggregate.source.observedOn, '2026-11-30');
  assert.equal(aggregate.source.observationMethod, 'manual-user-observation');
  assert.equal(aggregate.source.independentlyVerifiedByAgent, false);
  assert.equal(aggregate.source.sha256, crypto.createHash('sha256').update(googleBytes.toString('utf8').replaceAll('\r\n', '\n')).digest('hex'));
  assert.equal(aggregate.source.sha256TextEncoding, 'utf8-lf');
  assert.deepEqual(aggregate.items, []);
  assert.equal(aggregate.individualReviewStatus, 'pending');
  assert.equal(aggregate.reusePermissionStatus, 'pending');
});

test('rejects invalid ratings, review counts, dates, and unsupported provenance', () => {
  const change = (edit) => {
    const value = JSON.parse(googleBytes);
    edit(value);
    return () => buildGoogleObservation(Buffer.from(JSON.stringify(value)));
  };
  for (const invalid of [-1, 5.1, '4.5', null]) {
    assert.throws(change((value) => { value.aggregateRating.value = invalid; }), /rating/);
  }
  for (const invalid of [-1, 1.5, '3,165', Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(change((value) => { value.aggregateRating.reviewCount = invalid; }), /review count/);
  }
  assert.throws(change((value) => { value.source.observedOn = '2026-02-30'; }), /provenance\/date/);
  assert.throws(change((value) => { value.source.independentlyVerifiedByAgent = true; }), /provenance/);
  assert.throws(change((value) => { value.source.url = 'http://example.com'; }), /source URL/);
});

test('rejects review text or permission claims unsupported by the supplied observation', () => {
  const value = JSON.parse(googleBytes);
  value.reviews.items.push({ text: 'Unverified review content' });
  assert.throws(() => buildGoogleObservation(Buffer.from(JSON.stringify(value))), /must remain pending/);
  value.reviews.items = [];
  value.reviews.reusePermissionStatus = 'confirmed';
  assert.throws(() => buildGoogleObservation(Buffer.from(JSON.stringify(value))), /must remain pending/);
});

test('adding Google observations changes no menu categories, prices, options, or image gates', async () => {
  const bytes = await readFile(sourceUrl);
  const before = buildSeedData(bytes);
  const after = buildSeedData(bytes, googleBytes);
  assert.deepEqual(after.categories, before.categories);
  assert.deepEqual(after.products, before.products);
  assert.deepEqual(after.source, before.source);
  assert.deepEqual(after.reviews, buildGoogleObservation(googleBytes));
});

test('Windows and Linux line endings produce identical seed data and text fingerprints', async () => {
  const menuLf = (await readFile(sourceUrl, 'utf8')).replaceAll('\r\n', '\n');
  const googleLf = googleBytes.toString('utf8').replaceAll('\r\n', '\n');
  const unix = buildSeedData(Buffer.from(menuLf), Buffer.from(googleLf));
  const windows = buildSeedData(Buffer.from(menuLf.replaceAll('\n', '\r\n')), Buffer.from(googleLf.replaceAll('\n', '\r\n')));
  assert.deepEqual(windows, unix);
});
