'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadCatalogFromCsv } = require('../scripts/load-catalog');

const FIXTURES = path.join(__dirname, 'fixtures');

test('loadCatalogFromCsv reads products with Shopify Option columns', () => {
  const result = loadCatalogFromCsv(FIXTURES);
  assert.ok(result.products.length > 0);
  const romance = result.products.find(p => p.handle === 'blind-date-with-a-book-romance');
  assert.ok(romance, 'should find romance product');
  assert.equal(romance.isBlindDate, true);
  assert.equal(romance.genreHandle, 'romance');
  assert.ok(romance.options['Tier']?.includes('Original'), 'should have Original tier');
  assert.ok(romance.options['Tier']?.includes('Deluxe'), 'should have Deluxe tier');
});

test('loadCatalogFromCsv parses Genre metafield sub-genres', () => {
  const result = loadCatalogFromCsv(FIXTURES);
  const romance = result.products.find(p => p.handle === 'blind-date-with-a-book-romance');
  assert.ok(Array.isArray(romance.subGenres));
  assert.ok(romance.subGenres.includes('romantasy'));
  assert.ok(romance.subGenres.includes('contemporary-romance'));
});

test('loadCatalogFromCsv derives collections from blind-date products', () => {
  const result = loadCatalogFromCsv(FIXTURES);
  assert.ok(result.collections.length >= 2);
  assert.ok(result.collections.some(c => c.handle === 'romance'));
  assert.ok(result.collections.some(c => c.handle === 'fantasy'));
  const romance = result.collections.find(c => c.handle === 'romance');
  assert.equal(romance.title, 'Romance');
});

test('loadCatalogFromCsv includes non-blind-date products', () => {
  const result = loadCatalogFromCsv(FIXTURES);
  const bundle = result.products.find(p => p.handle === 'autumn-notes-bundle');
  assert.ok(bundle, 'should include non-blind-date products');
  assert.equal(bundle.isBlindDate, false);
});

test('loadCatalogFromCsv returns empty arrays when CSV files missing', () => {
  const result = loadCatalogFromCsv('/nonexistent/dir');
  assert.deepEqual(result.products, []);
  assert.deepEqual(result.collections, []);
});
