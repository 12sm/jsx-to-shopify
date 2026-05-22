'use strict';
const fs = require('node:fs');
const path = require('node:path');

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif']);
const SRC_EXTS = new Set(['.jsx', '.html']);

function walkDir(dir, extFilter, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
      walkDir(full, extFilter, results);
    } else if (entry.isFile() && extFilter.has(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results;
}

function extractAssets(prototypeDir) {
  const local = walkDir(prototypeDir, IMAGE_EXTS).map(p => ({
    path: path.relative(prototypeDir, p).split(path.sep).join('/'),
    recommendation: 'copy',
  }));

  const externalSet = new Set();
  // Create regex fresh each call to avoid stale lastIndex from /g flag
  const EXTERNAL_IMG_RE = /src=["'](https?:\/\/[^"']+\.(png|jpe?g|gif|svg|webp|avif)[^"']*)["']/gi;
  const srcFiles = walkDir(prototypeDir, SRC_EXTS);
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = EXTERNAL_IMG_RE.exec(content)) !== null) {
      externalSet.add(m[1]);
    }
    EXTERNAL_IMG_RE.lastIndex = 0;
  }

  const external = [...externalSet].map(url => ({ url, recommendation: 'image_picker' }));
  return { local, external, flagged: [] };
}

module.exports = { extractAssets };
