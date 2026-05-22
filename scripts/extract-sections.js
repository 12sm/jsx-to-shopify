'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseJsxSections } = require('./lib/parse-jsx-sections');

function extractSections(prototypeDir) {
  const sections = [];
  const files = fs.readdirSync(prototypeDir).filter(f => f.endsWith('.jsx'));

  for (const file of files) {
    const fullPath = path.join(prototypeDir, file);
    const jsx = fs.readFileSync(fullPath, 'utf8');
    const found = parseJsxSections(jsx, file);
    sections.push(...found);
  }

  return sections;
}

module.exports = { extractSections };
