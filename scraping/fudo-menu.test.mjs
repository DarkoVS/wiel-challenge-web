import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { imageExtension, request, toMinorUnits, validateMenu } from './fudo-menu.mjs';

const product = (overrides = {}) => ({
  id: 1, name: 'Burger', description: null, productCategoryId: 3,
  price: 19000, priceDelivery: 19000, pricePickup: 19000,
  sellAlone: true, isAvailable: true, productGroups: [], ...overrides,
});
const categories = [{ id: 3, name: 'Burgers' }];

test('prices become exact integer centavos, including decimal prices', () => {
  assert.equal(toMinorUnits(19000), 1900000);
  assert.equal(toMinorUnits(0.29), 29);
  assert.equal(toMinorUnits(12.5), 1250);
  assert.equal(toMinorUnits(0), 0);
  for (const bad of [-1, NaN, Infinity, null, '12', 1.001, 1e20]) {
    assert.throws(() => toMinorUnits(bad));
  }
});

test('standalone items require categories; options can have unpublished categories', () => {
  assert.doesNotThrow(() => validateMenu(categories, [product(), product({ id: 2, sellAlone: false, productCategoryId: 47 })]));
  assert.throws(() => validateMenu(categories, [product({ productCategoryId: 47 })]), /Missing menu category/);
  assert.throws(() => validateMenu(categories, [product(), product()]), /duplicate/);
  assert.throws(() => validateMenu(categories, []), /nonempty/);
});

test('all group options must resolve to products with valid incremental prices', () => {
  const withOption = product({ productGroups: [{ productGroupProducts: [{ productId: 2, price: 0 }] }] });
  assert.throws(() => validateMenu(categories, [withOption]), /Missing option/);
  assert.doesNotThrow(() => validateMenu(categories, [withOption, product({ id: 2, sellAlone: false })]));
});

test('downloads reject non-HTTPS and unrelated hosts before connecting', () => {
  for (const url of ['http://menu.fu.do/', 'https://example.com/', 'https://user:pass@menu.fu.do/']) {
    assert.throws(() => request(url), /Unsupported public source/);
  }
});

test('image responses must match supported image signatures', () => {
  assert.equal(imageExtension('image/jpeg', Buffer.from([255, 216, 255, 224])), 'jpg');
  assert.equal(imageExtension('application/octet-stream', Buffer.from([255, 216, 255, 224])), 'jpg');
  assert.equal(imageExtension('image/png', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'png');
  assert.equal(imageExtension('image/webp', Buffer.from('RIFF0000WEBP')), 'webp');
  assert.throws(() => imageExtension('image/jpeg', Buffer.from('<html>')), /Unexpected image/);
  assert.throws(() => imageExtension('application/octet-stream', Buffer.from('<html>')), /Unexpected image/);
});

test('collected dataset has valid relationships, exact prices, and local image files', async () => {
  const base = new URL('./output/', import.meta.url);
  const menu = JSON.parse(await readFile(new URL('fudo-menu.json', base), 'utf8'));
  validateMenu(menu.categories, menu.products);
  assert.equal(menu.sourceUrl, 'https://menu.fu.do/holandeserrante');
  assert.equal(menu.restaurant.currency, 'ARS');
  assert.ok(Number.isFinite(Date.parse(menu.capturedAt)));
  for (const item of menu.products) {
    for (const field of ['price', 'priceDelivery', 'pricePickup']) {
      assert.equal(item[`${field}Minor`], toMinorUnits(item[field]));
    }
    if (item.image) {
      assert.match(item.imageFile, /^images\/\d+\.(jpg|png|webp)$/);
      const bytes = await readFile(new URL(item.imageFile, base));
      const ext = item.imageFile.split('.').at(-1);
      assert.equal(imageExtension(`image/${ext === 'jpg' ? 'jpeg' : ext}`, bytes), ext);
    } else assert.equal(item.imageFile, null);
  }
});
