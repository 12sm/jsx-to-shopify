'use strict';

// ── Component detection ──────────────────────────────────────────────────────
const COMPONENT_RE = /(?:^|\n)(?:const|function)\s+([A-Z][A-Za-z0-9]+)\s*[=(]/g;

// Only components that render a <section are homepage sections
const SECTION_TAG_RE = /<section[\s>]/;

// Utility/snippet components — not sections
const UTILITY_NAMES = new Set([
  'Tape', 'Sticker', 'WrappedBook', 'LeavesImage', 'LeafGarland',
  'Stamp', 'BookStackPlaceholder', 'App',
]);

// ── Font sizes ───────────────────────────────────────────────────────────────
function extractFontSizes(body) {
  const sizes = {};

  for (const level of [1, 2, 3, 4]) {
    const re = new RegExp(`<h${level}[^>]*?fontSize:\\s*(\\d+(?:\\.\\d+)?)`, 's');
    const m = body.match(re);
    if (m) sizes[`h${level}`] = Number(m[1]);
  }

  // Body: first <p fontSize> that appears BEFORE .map(
  const mapIdx = body.indexOf('.map(');
  const preMap = mapIdx > -1 ? body.slice(0, mapIdx) : body;
  const pMatch = preMap.match(/<p[^>]*?fontSize:\s*(\d+(?:\.\d+)?)/s);
  if (pMatch) sizes.body = Number(pMatch[1]);

  // Block title: h3 fontSize INSIDE .map callback
  if (mapIdx > -1) {
    const postMap = body.slice(mapIdx);
    const bh3 = postMap.match(/<h3[^>]*?fontSize:\s*(\d+(?:\.\d+)?)/s);
    if (bh3) sizes.blockTitle = Number(bh3[1]);
  }

  return sizes;
}

// ── Section background color ─────────────────────────────────────────────────
function extractBgColor(body) {
  // background: 'rgba(...)' or background: "..." (quoted string)
  const m1 = body.match(/<section[^>]*?background(?:Color)?:\s*['"]([^'"]+)['"]/s);
  if (m1) return m1[1];
  // background: rgba(...) without quotes
  const m2 = body.match(/<section[^>]*?background:\s*(rgba\([^)]+\))/s);
  if (m2) return m2[1];
  return null;
}

// ── Grid columns ─────────────────────────────────────────────────────────────
function extractGridCols(body) {
  const m = body.match(/gridTemplateColumns:\s*['"]([^'"]+)['"]/);
  return m ? m[1] : null;
}

// ── Snippet refs ─────────────────────────────────────────────────────────────
const SNIPPET_NAMES = ['Sticker', 'Tape', 'WrappedBook', 'LeavesImage', 'LeafGarland'];
function extractSnippetRefs(body) {
  return SNIPPET_NAMES.filter(s => new RegExp(`<${s}[\\s/]`).test(body));
}

// ── Default content ──────────────────────────────────────────────────────────
function extractDefaultContent(body) {
  const content = {};

  const h2m = body.match(/<h2[^>]*>\s*([A-Za-z][^<{]{4,})/);
  if (h2m) content.heading = h2m[1].trim().replace(/\s+/g, ' ');

  const ew = body.match(/className="[^"]*eyebrow[^"]*"[^>]*>\s*([^<{]+)/);
  if (ew) content.eyebrow = ew[1].trim();

  const mapIdx = body.indexOf('.map(');
  const region = mapIdx > -1 ? body.slice(0, mapIdx) : body;
  const pm = region.match(/<p[^>]*>\s*([A-Za-z][^<{]{15,})/);
  if (pm) content.body = pm[1].trim().replace(/\s+/g, ' ');

  return content;
}

// ── Block shape + instances ──────────────────────────────────────────────────
function inferFieldType(key) {
  if (/color$/i.test(key)) return 'select';
  if (/rotate|rotation/i.test(key)) return 'range';
  if (/^(icon|sticker|tone|ribbon|style|kind)$/i.test(key)) return 'select';
  if (/^(title|name|label|number|eyebrow|tag|vibe|tagline)$/i.test(key)) return 'text';
  if (/^(body|desc|description|content|inclusions|quote)$/i.test(key)) return 'richtext';
  if (/^(image|photo|avatar|src)$/i.test(key)) return 'image_picker';
  if (/^(link|url|href)$/i.test(key)) return 'url';
  if (/^(id|key)$/.test(key)) return null;
  return 'text';
}

function extractBlockData(body) {
  const keyMeta = new Map();
  const blockInstances = [];

  const arrayRe = /const\s+\w+\s*=\s*\[([\s\S]*?)\](?:\s*;|\s*\n)/g;
  let arrayMatch;

  while ((arrayMatch = arrayRe.exec(body)) !== null) {
    const arrayBody = arrayMatch[1];

    const objRe = /\{([^{}]+)\}/g;
    let objMatch;

    while ((objMatch = objRe.exec(arrayBody)) !== null) {
      const obj = {};
      const kvRe = /(\w+):\s*(?:'([^']*)'|"([^"]*)"|([-\d.]+))/g;
      let kv;

      while ((kv = kvRe.exec(objMatch[1])) !== null) {
        const key = kv[1];
        if (key === 'key') continue;

        const type = inferFieldType(key);
        if (!type) continue;

        const strVal = kv[2] ?? kv[3];
        const numVal = kv[4] !== undefined ? Number(kv[4]) : undefined;
        const val = strVal ?? numVal;

        obj[key] = val;

        if (!keyMeta.has(key)) {
          keyMeta.set(key, { inferredType: type, exampleValues: [] });
        }
        const entry = keyMeta.get(key);
        if (val !== undefined && !entry.exampleValues.includes(val)) {
          entry.exampleValues.push(val);
        }
      }

      if (Object.keys(obj).length > 0) blockInstances.push(obj);
    }
  }

  const blockShape = Array.from(keyMeta.entries()).map(([key, meta]) => ({
    key,
    ...meta,
  }));

  return { blockShape, blockInstances };
}

// ── Main ─────────────────────────────────────────────────────────────────────
function parseJsxSections(jsxString, sourcePath) {
  const sections = [];

  const componentMatches = [];
  const re = new RegExp(COMPONENT_RE.source, 'g');
  let match;
  while ((match = re.exec(jsxString)) !== null) {
    componentMatches.push({ name: match[1], start: match.index });
  }

  for (let i = 0; i < componentMatches.length; i++) {
    const { name, start } = componentMatches[i];
    const end = componentMatches[i + 1]?.start ?? jsxString.length;
    const body = jsxString.slice(start, end);

    if (UTILITY_NAMES.has(name)) continue;
    if (!SECTION_TAG_RE.test(body)) continue;

    const contentTypes = [];
    if (/<h[1-6][\s>]/.test(body)) contentTypes.push('heading');
    if (/<p[\s>]/.test(body)) contentTypes.push('body');
    if (/<img\s/.test(body)) contentTypes.push('image');
    if (/<button[\s>]/.test(body)) contentTypes.push('cta');

    const { blockShape, blockInstances } = extractBlockData(body);

    sections.push({
      componentName: name,
      sourcePath,
      contentTypes,
      hasRepeatingBlocks: /\.map\s*\(/.test(body),
      fontSizes: extractFontSizes(body),
      bgColor: extractBgColor(body),
      gridCols: extractGridCols(body),
      blockShape,
      blockInstances,
      defaultContent: extractDefaultContent(body),
      snippetRefs: extractSnippetRefs(body),
    });
  }

  return sections;
}

module.exports = { parseJsxSections };
