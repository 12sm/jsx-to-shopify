'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { extractAssets } = require('../scripts/extract-assets');

let tmpDir;

test('before', () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-assets-'));
  fs.mkdirSync(path.join(tmpDir, 'assets'));
  fs.writeFileSync(path.join(tmpDir, 'assets', 'logo.png'), 'PNG');
  fs.writeFileSync(path.join(tmpDir, 'page.jsx'), `
    <img src="assets/logo.png" alt="Logo" />
    <img src="https://cdn.example.com/hero.jpg" alt="Hero" />
  `);
});

test('finds local image files', () => {
  const result = extractAssets(tmpDir);
  assert.ok(result.local.some(a => a.path.includes('logo.png')));
});

test('flags external URLs from JSX source', () => {
  const result = extractAssets(tmpDir);
  assert.ok(result.external.some(a => a.url.includes('cdn.example.com')));
});

test('local assets default recommendation is copy', () => {
  const result = extractAssets(tmpDir);
  const logo = result.local.find(a => a.path.includes('logo.png'));
  assert.equal(logo.recommendation, 'copy');
});

test('external assets default recommendation is image_picker', () => {
  const result = extractAssets(tmpDir);
  const hero = result.external.find(a => a.url.includes('cdn.example.com'));
  assert.equal(hero.recommendation, 'image_picker');
});

test('after', () => {
  fs.rmSync(tmpDir, { recursive: true });
});
