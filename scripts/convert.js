'use strict';
const path = require('node:path');
const { scaffoldDawn } = require('./scaffold-dawn');
const { loadCatalogFromCsv } = require('./load-catalog');
const { extractTokens } = require('./extract-tokens');
const { extractSections } = require('./extract-sections');
const { extractAssets } = require('./extract-assets');
const { stubSchemas } = require('./stub-schemas');
const { readSummary, writeSummary, mergeSummary } = require('./lib/write-summary');

async function main() {
  const prototypeDir = process.argv[2];
  if (!prototypeDir) {
    console.error('Usage: node scripts/convert.js <path-to-prototype-folder>');
    process.exit(1);
  }

  const absPrototypeDir = path.resolve(prototypeDir);
  const themeDir = path.join(absPrototypeDir, '..', 'theme');
  const summaryPath = path.join(absPrototypeDir, '_conversion-summary.json');
  const stylesPath = path.join(absPrototypeDir, 'styles.css');

  console.log('\n[convert] JSX → Shopify Liquid Conversion');
  console.log(`[convert] Prototype: ${absPrototypeDir}`);
  console.log(`[convert] Theme output: ${themeDir}\n`);

  let summary = readSummary(summaryPath);

  // Step 0: Scaffold Dawn
  console.log('[0/5] Scaffolding Dawn…');
  scaffoldDawn(themeDir);

  // Step 1: Load catalog
  console.log('[1/5] Loading catalog…');
  const catalog = loadCatalogFromCsv(absPrototypeDir);
  console.log(`      Found ${catalog.products.length} product(s), ${catalog.collections.length} collection(s)`);
  summary = mergeSummary(summary, { catalog });

  // Step 2: Extract tokens
  console.log('[2/5] Extracting design tokens…');
  const tokens = extractTokens(stylesPath);
  const colorCount = Object.keys(tokens.colors).length;
  const fontCount = Object.keys(tokens.fonts).length;
  console.log(`      Found ${colorCount} color(s), ${fontCount} font(s)`);
  summary = mergeSummary(summary, { tokens });

  // Step 3: Extract sections
  console.log('[3/5] Extracting sections…');
  const sections = extractSections(absPrototypeDir);
  console.log(`      Found ${sections.length} section(s)`);
  summary = mergeSummary(summary, { sections });

  // Step 4: Extract assets
  console.log('[4/5] Inventorying assets…');
  const assets = extractAssets(absPrototypeDir);
  console.log(`      ${assets.local.length} local, ${assets.external.length} external`);
  summary = mergeSummary(summary, { assets });

  // Step 5: Stub schemas
  console.log('[5/5] Generating schema stubs…');
  const sectionStubs = stubSchemas(sections, catalog);
  summary = mergeSummary(summary, { sections: sectionStubs });

  writeSummary(summaryPath, summary);

  console.log(`\n[convert] ✓ Summary written to ${summaryPath}`);
  console.log('[convert] Ready for the skill decision layer.\n');
  console.log('Next: open Claude Code in this repo and run the shopify-theme-conversion skill.');
}

main().catch(err => { console.error(err); process.exit(1); });
