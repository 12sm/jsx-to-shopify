'use strict';
const fs = require('node:fs');

// Factory function — call as EMPTY_SUMMARY() to get a fresh empty summary object
const EMPTY_SUMMARY = () => ({
  catalog: { products: [], collections: [], pages: [], metafields: [] },
  tokens: { colors: {}, fonts: {}, spacing: {} },
  sections: [],
  assets: { local: [], external: [], flagged: [] },
  humanAnswers: {},
  generationStatus: {},
});

function readSummary(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return EMPTY_SUMMARY();
  }
}

function writeSummary(filePath, data) {
  fs.mkdirSync(require('node:path').dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function mergeSummary(base, patch) {
  const result = structuredClone(base);
  for (const [key, val] of Object.entries(patch)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      result[key] = mergeSummary(result[key] ?? {}, val);
    } else {
      result[key] = val;
    }
  }
  return result;
}

module.exports = { readSummary, writeSummary, mergeSummary, EMPTY_SUMMARY };
