'use strict';

// ── Helpers ──────────────────────────────────────────────────────────────────
function componentToHandle(name) {
  return name.replace(/([A-Z])/g, (m, l, i) => (i > 0 ? '-' : '') + l.toLowerCase()).replace(/^-/, '');
}

function componentToLabel(name) {
  return name.replace(/^Haven/, '').trim() || name;
}

// Snap value to nearest valid step within [min, max], clean float artifacts
// Uses Math.floor to truncate toward the lower step on half-step values.
// The intermediate division is rounded to 10 decimal places to avoid
// floating point drift (e.g. 1.2/0.2 = 5.9999... instead of 6).
function snapToStep(value, min, max, step) {
  const rawSteps = (value - min) / step;
  const stepsRounded = parseFloat(rawSteps.toFixed(10));
  const steps = Math.floor(stepsRounded);
  const snapped = min + steps * step;
  const clamped = Math.max(min, Math.min(max, snapped));
  return parseFloat(clamped.toFixed(4));
}

// ── Range config for known field names ───────────────────────────────────────
const RANGE_DEFAULTS = {
  card_rotation: { min: -2, max: 2, step: 0.2, unit: '°', default: 0 },
  rotation:      { min: -2, max: 2, step: 0.2, unit: '°', default: 0 },
  icon_rotate:   { min: -15, max: 15, step: 1, unit: '°', default: 0 },
  sticker_rotate:{ min: -20, max: 20, step: 2, unit: '°', default: 0 },
  rotate:        { min: -20, max: 20, step: 2, unit: '°', default: 0 },
};

function getRangeConfig(key) {
  for (const [pattern, config] of Object.entries(RANGE_DEFAULTS)) {
    if (key === pattern || key.endsWith(pattern)) return config;
  }
  return { min: -10, max: 10, step: 1, unit: '', default: 0 };
}

// ── Known select options for common field names ───────────────────────────────
const SELECT_OPTIONS = {
  tape_color:   [{ value: 'butter', label: 'Butter' }, { value: 'sage', label: 'Sage' }, { value: 'rose', label: 'Rose' }, { value: 'terracotta', label: 'Terracotta' }],
  accent_color: [{ value: 'rose', label: 'Rose' }, { value: 'butter', label: 'Butter' }, { value: 'sage', label: 'Sage' }, { value: 'terracotta', label: 'Terracotta' }],
  color:        [{ value: 'rose', label: 'Rose' }, { value: 'butter', label: 'Butter' }, { value: 'sage', label: 'Sage' }, { value: 'terracotta', label: 'Terracotta' }],
  sticker:      [{ value: 'none', label: 'None' }, { value: 'leaf', label: 'Leaf' }, { value: 'heart', label: 'Heart' }, { value: 'gift', label: 'Gift' }, { value: 'star', label: 'Star' }, { value: 'teacup', label: 'Teacup' }],
  icon:         [{ value: 'none', label: 'None' }, { value: 'gift', label: 'Gift' }, { value: 'heart', label: 'Heart' }, { value: 'star', label: 'Star' }, { value: 'leaf', label: 'Leaf' }, { value: 'teacup', label: 'Teacup' }],
};

// ── Block shape → schema settings ────────────────────────────────────────────
function blockShapeToSettings(blockShape) {
  return blockShape.map(({ key, inferredType, exampleValues }) => {
    const firstVal = exampleValues[0];
    const label = key.replace(/_/g, ' ');

    if (inferredType === 'range') {
      const config = getRangeConfig(key);
      const rawDefault = typeof firstVal === 'number' ? firstVal : config.default;
      return { type: 'range', id: key, label, ...config, default: snapToStep(rawDefault, config.min, config.max, config.step) };
    }
    if (inferredType === 'select') {
      const options = SELECT_OPTIONS[key] ?? exampleValues.map(v => ({ value: String(v), label: String(v) }));
      return { type: 'select', id: key, label, options, default: String(firstVal ?? options[0]?.value ?? '') };
    }
    if (inferredType === 'richtext') {
      return { type: 'richtext', id: key, label, default: firstVal ? `<p>${firstVal}</p>` : '<p></p>' };
    }
    if (inferredType === 'image_picker') {
      return { type: 'image_picker', id: key, label };
    }
    if (inferredType === 'url') {
      return { type: 'url', id: key, label };
    }
    return { type: 'text', id: key, label, default: String(firstVal ?? '') };
  });
}

// ── Block instances → preset blocks (with step snapping) ─────────────────────
function instanceToPresetBlock(instance, blockShape) {
  const settings = {};
  for (const [key, value] of Object.entries(instance)) {
    const shapeDef = blockShape.find(s => s.key === key);
    if (shapeDef?.inferredType === 'range') {
      const config = getRangeConfig(key);
      settings[key] = snapToStep(Number(value), config.min, config.max, config.step);
    } else {
      settings[key] = value;
    }
  }
  return { type: 'item', settings };
}

// ── Base section-level settings ───────────────────────────────────────────────
function baseSettings(contentTypes, defaultContent = {}) {
  const settings = [
    { type: 'text', id: 'eyebrow', label: 'Eyebrow label', default: defaultContent.eyebrow ?? '' },
    { type: 'richtext', id: 'heading_html', label: 'Heading', default: defaultContent.heading ? `<p>${defaultContent.heading}</p>` : '<p></p>' },
  ];
  if (contentTypes.includes('body')) {
    settings.push({ type: 'richtext', id: 'body', label: 'Body text', default: defaultContent.body ? `<p>${defaultContent.body}</p>` : '<p></p>' });
  }
  if (contentTypes.includes('image')) {
    settings.push({ type: 'image_picker', id: 'image', label: 'Section image' });
  }
  if (contentTypes.includes('cta')) {
    settings.push({ type: 'text', id: 'cta_label', label: 'Button label', default: 'Shop now' });
    settings.push({ type: 'url', id: 'cta_link', label: 'Button link' });
  }
  return settings;
}

// ── Font size → clamp() suggestion ───────────────────────────────────────────
function deriveFontMeta(fontSizes = {}) {
  const meta = {};
  const BASE = 16;
  if (fontSizes.h1) meta.h1 = { px: fontSizes.h1, clamp: `clamp(2.5rem, 6vw, ${(fontSizes.h1 / BASE).toFixed(4).replace(/\.?0+$/, '')}rem)` };
  if (fontSizes.h2) meta.h2 = { px: fontSizes.h2, clamp: `clamp(2rem, 4.5vw, ${(fontSizes.h2 / BASE).toFixed(4).replace(/\.?0+$/, '')}rem)` };
  if (fontSizes.h3) meta.h3 = { px: fontSizes.h3, clamp: `clamp(1.25rem, 2vw, ${(fontSizes.h3 / BASE).toFixed(4).replace(/\.?0+$/, '')}rem)` };
  if (fontSizes.body) meta.body = { px: fontSizes.body };
  if (fontSizes.blockTitle) meta.blockTitle = { px: fontSizes.blockTitle, clamp: `clamp(1rem, 1.5vw, ${(fontSizes.blockTitle / BASE).toFixed(4).replace(/\.?0+$/, '')}rem)` };
  return meta;
}

// ── Main ──────────────────────────────────────────────────────────────────────
function stubSchemas(sections, catalog) {
  return sections.map(section => {
    const handle = componentToHandle(section.componentName);
    const label = componentToLabel(section.componentName);
    const defaultContent = section.defaultContent ?? {};
    const blockShape = section.blockShape ?? [];
    const blockInstances = section.blockInstances ?? [];

    const blockSettings = blockShapeToSettings(blockShape);

    const presetBlocks = blockInstances.length > 0
      ? blockInstances.map(inst => instanceToPresetBlock(inst, blockShape))
      : blockShape.length > 0 ? [instanceToPresetBlock(blockShape.reduce((o, { key, exampleValues }) => { o[key] = exampleValues[0]; return o; }, {}), blockShape)] : [];

    const schema = {
      name: `Haven · ${label}`,
      tag: 'section',
      class: `section-${handle}`,
      settings: baseSettings(section.contentTypes, defaultContent),
      blocks: section.hasRepeatingBlocks ? [{ type: 'item', name: 'Item', settings: blockSettings }] : [],
      presets: [{ name: `Haven · ${label}`, ...(section.hasRepeatingBlocks && presetBlocks.length > 0 ? { blocks: presetBlocks } : {}) }],
    };

    return {
      componentName: section.componentName,
      handle,
      sourcePath: section.sourcePath,
      schema,
      layout: {
        bgColor: section.bgColor ?? null,
        gridCols: section.gridCols ?? null,
        snippetRefs: section.snippetRefs ?? [],
      },
      fontMeta: deriveFontMeta(section.fontSizes),
      catalogContext: {
        productCount: catalog.products.length,
        variantSample: catalog.products[0]?.options?.['Tier'] ?? [],
        collectionHandles: catalog.collections.map(c => c.handle),
      },
    };
  });
}

module.exports = { stubSchemas, snapToStep };
