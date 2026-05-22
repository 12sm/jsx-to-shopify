'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const DAWN_REPO = 'https://github.com/Shopify/dawn.git';

function scaffoldDawn(themeDir) {
  if (fs.existsSync(themeDir)) {
    console.log(`[scaffold-dawn] theme/ already exists — skipping clone`);
    return { skipped: true };
  }

  console.log(`[scaffold-dawn] Cloning Dawn into ${themeDir}…`);
  execFileSync('git', ['clone', '--depth', '1', DAWN_REPO, themeDir], { stdio: 'inherit' });

  // Remove Dawn's .git so theme/ doesn't become a nested repo
  fs.rmSync(path.join(themeDir, '.git'), { recursive: true, force: true });

  // Strip Dawn's base stylesheet — we replace it with haven-base.css
  const baseCss = path.join(themeDir, 'assets', 'base.css');
  if (fs.existsSync(baseCss)) {
    fs.writeFileSync(baseCss, '/* Replaced by your theme — see your base CSS file */\n');
  }

  // Clear Dawn's default homepage sections from index.json
  const indexJson = path.join(themeDir, 'templates', 'index.json');
  if (fs.existsSync(indexJson)) {
    try {
      const template = JSON.parse(fs.readFileSync(indexJson, 'utf8'));
      template.sections = {};
      template.order = [];
      fs.writeFileSync(indexJson, JSON.stringify(template, null, 2));
    } catch {
      console.warn('[scaffold-dawn] Could not parse templates/index.json — skipping reset');
    }
  }

  console.log(`[scaffold-dawn] Dawn scaffolded and stripped`);
  return { skipped: false, themeDir };
}

module.exports = { scaffoldDawn };
