'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { extractTokens } = require('../scripts/extract-tokens');

const FIXTURE_CSS = path.join(__dirname, 'fixtures/sample.css');

test('extractTokens reads a CSS file and returns token map', () => {
  const result = extractTokens(FIXTURE_CSS);
  assert.ok(result.colors['paper'], 'should have paper color');
  assert.ok(result.fonts['font-display'], 'should have display font');
  assert.ok(result.spacing['s-4'], 'should have spacing token');
});

test('extractTokens throws on missing file', () => {
  assert.throws(() => extractTokens('/nonexistent.css'), /ENOENT/);
});
