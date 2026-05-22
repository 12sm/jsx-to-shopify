'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv } = require('../scripts/lib/parse-csv');

test('parses header row and data rows', () => {
  const csv = `Handle,Title,Price\nblind-date,Blind Date,18.00\n`;
  const result = parseCsv(csv);
  assert.equal(result.length, 1);
  assert.equal(result[0].Handle, 'blind-date');
  assert.equal(result[0].Title, 'Blind Date');
});

test('handles quoted fields with commas', () => {
  const csv = `Handle,Title\ntest,"Hello, World"\n`;
  const result = parseCsv(csv);
  assert.equal(result[0].Title, 'Hello, World');
});

test('returns empty array for header-only CSV', () => {
  const result = parseCsv('Handle,Title\n');
  assert.equal(result.length, 0);
});

test('handles quoted fields containing newlines', () => {
  const csv = `Handle,Description\ntest,"Line one\nLine two"\n`;
  const result = parseCsv(csv);
  assert.equal(result.length, 1);
  assert.ok(result[0].Description.includes('Line one'));
  assert.ok(result[0].Description.includes('Line two'));
});
