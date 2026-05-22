'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { findHardcodedValues } = require('../scripts/validate');

let tmpDir;

test('before', () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-validate-'));
});

test('flags hardcoded hex colors in liquid files', () => {
  fs.writeFileSync(path.join(tmpDir, 'test.liquid'), `
    <style>
      .btn { background: #b86b56; color: #3d2e1f; }
    </style>
  `);
  const violations = findHardcodedValues(tmpDir);
  assert.ok(violations.length >= 2, `expected ≥2 violations, got ${violations.length}`);
  assert.ok(violations.every(v => v.file && v.line && v.match));
});

test('does not flag CSS variable references', () => {
  fs.writeFileSync(path.join(tmpDir, 'clean.liquid'), `
    <style>.btn { background: var(--terracotta); }</style>
  `);
  const violations = findHardcodedValues(tmpDir);
  // Only the test.liquid violations, not clean.liquid
  assert.ok(violations.every(v => !v.file.includes('clean.liquid')));
});

test('after', () => {
  fs.rmSync(tmpDir, { recursive: true });
});
