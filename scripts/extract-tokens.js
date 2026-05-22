'use strict';
const fs = require('node:fs');
const { parseCssTokens } = require('./lib/parse-css-tokens');

function extractTokens(cssPath) {
  const css = fs.readFileSync(cssPath, 'utf8');
  return parseCssTokens(css);
}

module.exports = { extractTokens };
