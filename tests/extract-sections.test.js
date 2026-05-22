'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { extractSections } = require('../scripts/extract-sections');

const FIXTURE_DIR = path.join(__dirname, 'fixtures');

test('extractSections scans a directory for .jsx files', () => {
  const sections = extractSections(FIXTURE_DIR);
  assert.ok(sections.length > 0, 'should find sections in fixture JSX');
  assert.ok(sections.every(s => s.componentName && s.sourcePath));
});
