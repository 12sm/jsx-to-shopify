const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { readSummary, writeSummary, mergeSummary } = require('../scripts/lib/write-summary');

test('writeSummary creates file with correct shape', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-'));
  const file = path.join(dir, '_conversion-summary.json');
  writeSummary(file, { tokens: { colors: { paper: '#f4ead9' } } });
  const result = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(result.tokens.colors.paper, '#f4ead9');
  fs.rmSync(dir, { recursive: true });
});

test('readSummary returns empty scaffold when file missing', () => {
  const result = readSummary('/nonexistent/path.json');
  assert.deepEqual(Object.keys(result).sort(), [
    'assets', 'catalog', 'generationStatus', 'humanAnswers', 'sections', 'tokens'
  ].sort());
});

test('mergeSummary deep-merges without overwriting existing keys', () => {
  const base = { tokens: { colors: { paper: '#f4ead9' } }, catalog: {} };
  const patch = { tokens: { fonts: { display: 'DM Serif Display' } } };
  const result = mergeSummary(base, patch);
  assert.equal(result.tokens.colors.paper, '#f4ead9');
  assert.equal(result.tokens.fonts.display, 'DM Serif Display');
});
