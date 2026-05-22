'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseCsv } = require('./lib/parse-csv');

function findProductsCsv(csvDir) {
  // Try exact name first
  const exact = path.join(csvDir, 'products.csv');
  if (fs.existsSync(exact)) return exact;
  // Fall back to any products_export*.csv
  try {
    const match = fs.readdirSync(csvDir).find(f => /^products[_\-]export.*\.csv$/i.test(f));
    if (match) return path.join(csvDir, match);
  } catch { /* dir may not exist */ }
  return null;
}

function safeReadCsv(filePath) {
  if (!filePath) return [];
  try { return parseCsv(fs.readFileSync(filePath, 'utf8')); }
  catch { return []; }
}

function deriveGenreHandle(productHandle) {
  const prefix = 'blind-date-with-a-book-';
  if (productHandle.startsWith(prefix)) return productHandle.slice(prefix.length);
  return null;
}

function loadCatalogFromCsv(csvDir) {
  const productsPath = findProductsCsv(csvDir);
  const rawProducts = safeReadCsv(productsPath);
  const rawPages = safeReadCsv(path.join(csvDir, 'pages.csv'));
  const rawMetafields = safeReadCsv(path.join(csvDir, 'metafields.csv'));

  // Group rows by handle, collecting all variant option values
  const productMap = new Map();
  const genreColKey = Object.keys(rawProducts[0] || {}).find(k => k.toLowerCase().includes('genre')) || '';

  for (const row of rawProducts) {
    const handle = row['Handle'];
    if (!handle) continue;

    if (!productMap.has(handle)) {
      const genreHandle = deriveGenreHandle(handle);
      productMap.set(handle, {
        handle,
        title: row['Title'],
        isBlindDate: genreHandle !== null,
        genreHandle,
        options: {},
        subGenres: [],
        price: row['Variant Price'] || '',
      });
    }

    const entry = productMap.get(handle);

    // Collect option values
    for (const n of [1, 2, 3]) {
      const name = row[`Option${n} Name`];
      const value = row[`Option${n} Value`];
      if (name && value && name !== 'Title') {
        if (!entry.options[name]) entry.options[name] = [];
        if (!entry.options[name].includes(value)) entry.options[name].push(value);
      }
    }

    // Parse Genre metafield (semicolon-separated sub-genre handles) — first row only
    const genreMeta = genreColKey ? row[genreColKey] : '';
    if (genreMeta && entry.subGenres.length === 0) {
      entry.subGenres = genreMeta.split(';').map(s => s.trim()).filter(Boolean);
    }
  }

  const products = [...productMap.values()];

  // Derive top-level genre collections from blind-date product handles
  const collections = products
    .filter(p => p.isBlindDate && p.genreHandle)
    .map(p => ({
      handle: p.genreHandle,
      title: p.title.replace(/^Blind Date with a Book\s*[-–]\s*/i, '').trim(),
    }));

  return {
    products,
    collections,
    pages: rawPages.map(r => ({ handle: r['Handle'], title: r['Title'] })),
    metafields: rawMetafields,
  };
}

module.exports = { loadCatalogFromCsv };
