import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import { buildSeedData } from './prepare-seed.mjs';

const sourceUrl = new URL('./output/fudo-menu.json', import.meta.url);
const original = JSON.parse(await readFile(sourceUrl, 'utf8'));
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
  assert.deepEqual(saved, buildSeedData(bytes));
  assert.equal(saved.source.sha256, crypto.createHash('sha256').update(bytes).digest('hex'));
});
