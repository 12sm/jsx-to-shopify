'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const HEX_RE = /#([0-9a-fA-F]{3,8})\b/g;
const LIQUID_EXTS = new Set(['.liquid', '.css', '.js']);

function walkLiquid(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
      walkLiquid(full, results);
    } else if (entry.isFile() && LIQUID_EXTS.has(path.extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

function findHardcodedValues(themeDir) {
  const violations = [];
  for (const file of walkLiquid(themeDir)) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      // Skip lines that are pure CSS variable declarations or var() references
      if (line.includes('var(--')) return;
      const re = new RegExp(HEX_RE.source, 'g');
      let m;
      while ((m = re.exec(line)) !== null) {
        violations.push({ file: path.relative(themeDir, file), line: idx + 1, match: m[0] });
      }
    });
  }
  return violations;
}

function runThemeCheck(themeDir) {
  try {
    execSync(`shopify theme check "${themeDir}"`, { stdio: 'inherit' });
    return { passed: true };
  } catch (e) {
    return { passed: false, error: e.message };
  }
}

function validate(themeDir) {
  console.log('\n[validate] Scanning for hardcoded hex values…');
  const violations = findHardcodedValues(themeDir);
  if (violations.length === 0) {
    console.log('[validate] ✓ No hardcoded values found');
  } else {
    console.log(`[validate] ✗ ${violations.length} hardcoded value(s) found:`);
    violations.forEach(v => console.log(`  ${v.file}:${v.line} — ${v.match}`));
  }

  console.log('\n[validate] Running shopify theme check…');
  const check = runThemeCheck(themeDir);
  if (check.passed) {
    console.log('[validate] ✓ Theme check passed');
  } else {
    console.log('[validate] ✗ Theme check failed — see output above');
  }

  return { violations, themeCheckPassed: check.passed };
}

module.exports = { validate, findHardcodedValues, runThemeCheck };
