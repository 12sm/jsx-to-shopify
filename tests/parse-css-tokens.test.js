'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseCssTokens } = require('../scripts/lib/parse-css-tokens');

const css = `
:root {
  --paper: #f4ead9;
  --ink: #3d2e1f;
  --tape: rgba(232, 201, 122, 0.55);
  --font-display: "DM Serif Display", Georgia, serif;
  --font-body: "Lora", Georgia, serif;
  --s-4: 16px;
  --r-pill: 999px;
  --container: 1240px;
  --shadow-soft: 0 1px 2px rgba(61,46,31,0.08);
}
`;

test('extracts hex colors', () => {
  const result = parseCssTokens(css);
  assert.equal(result.colors['paper'], '#f4ead9');
  assert.equal(result.colors['ink'], '#3d2e1f');
});

test('extracts rgba colors', () => {
  const result = parseCssTokens(css);
  assert.ok(result.colors['tape'].startsWith('rgba'));
});

test('extracts font tokens', () => {
  const result = parseCssTokens(css);
  assert.ok(result.fonts['font-display'].includes('DM Serif Display'));
});

test('extracts spacing tokens', () => {
  const result = parseCssTokens(css);
  assert.equal(result.spacing['s-4'], '16px');
  assert.equal(result.spacing['r-pill'], '999px');
  assert.equal(result.spacing['container'], '1240px');
});

test('skips shadow tokens', () => {
  const result = parseCssTokens(css);
  assert.equal(result.colors['shadow-soft'], undefined);
});
