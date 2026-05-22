'use strict';

const COLOR_VALUE = /^(#[0-9a-fA-F]{3,8}|rgba?\(|hsl)/;
const FONT_NAME = /^--font-/;
const SPACING_NAME = /^--(s-|r-|container)/;
const SHADOW_NAME = /^--shadow/;

function extractRootBlock(css) {
  const match = css.match(/:root\s*\{([\s\S]*?)\}/);
  return match ? match[1] : '';
}

function parseCssTokens(css) {
  const tokens = { colors: {}, fonts: {}, spacing: {} };
  const rootBlock = extractRootBlock(css);
  if (!rootBlock) return tokens;

  const varRegex = /--([\w-]+)\s*:\s*((?:[^;(]|\([^)]*\))*)\s*;/g;
  let match;

  while ((match = varRegex.exec(rootBlock)) !== null) {
    const name = match[1].trim();
    const value = match[2].trim();

    if (SHADOW_NAME.test(`--${name}`)) continue;

    if (FONT_NAME.test(`--${name}`)) {
      tokens.fonts[name] = value;
    } else if (SPACING_NAME.test(`--${name}`)) {
      tokens.spacing[name] = value;
    } else if (COLOR_VALUE.test(value)) {
      tokens.colors[name] = value;
    }
  }

  return tokens;
}

module.exports = { parseCssTokens };
