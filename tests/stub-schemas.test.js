'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stubSchemas, snapToStep } = require('../scripts/stub-schemas');

const sections = [
  { componentName: 'HavenHero', sourcePath: 'sections-top.jsx', contentTypes: ['heading', 'body', 'image', 'cta'], hasRepeatingBlocks: true },
  { componentName: 'HavenProcess', sourcePath: 'sections-top.jsx', contentTypes: ['heading', 'body'], hasRepeatingBlocks: true },
];

const catalog = {
  products: [{ handle: 'blind-date-with-a-book', title: 'Blind Date with a Book', variants: [{ title: 'Original', price: '18.00' }, { title: 'Deluxe', price: '32.00' }] }],
  collections: [{ handle: 'romance', title: 'Romance' }, { handle: 'mystery', title: 'Mystery' }],
  pages: [],
  metafields: [],
};

test('generates one schema stub per section', () => {
  const stubs = stubSchemas(sections, catalog);
  assert.equal(stubs.length, 2);
});

test('schema stub includes section name derived from component name', () => {
  const stubs = stubSchemas(sections, catalog);
  const hero = stubs.find(s => s.componentName === 'HavenHero');
  assert.ok(hero.schema.name.includes('Hero'));
});

test('sections with repeating blocks get a blocks array in schema', () => {
  const stubs = stubSchemas(sections, catalog);
  assert.ok(stubs.every(s => Array.isArray(s.schema.blocks)));
});

test('image content type adds image_picker setting', () => {
  const stubs = stubSchemas(sections, catalog);
  const hero = stubs.find(s => s.componentName === 'HavenHero');
  assert.ok(hero.schema.settings.some(s => s.type === 'image_picker'));
});

test('includes catalog context in stub metadata', () => {
  const stubs = stubSchemas(sections, catalog);
  assert.ok(stubs[0].catalogContext);
});

// Rich sections fixture for new tests
const richSections = [
  {
    componentName: 'HavenProcess',
    sourcePath: 'sections-top.jsx',
    contentTypes: ['heading', 'body'],
    hasRepeatingBlocks: true,
    fontSizes: { h2: 64, blockTitle: 28, body: 18 },
    bgColor: 'rgba(217,200,166,0.25)',
    gridCols: '1fr 1fr 1fr',
    blockShape: [
      { key: 'number', inferredType: 'text', exampleValues: ['01', '02', '03'] },
      { key: 'title', inferredType: 'text', exampleValues: ['Choose your genre'] },
      { key: 'tape_color', inferredType: 'select', exampleValues: ['sage', 'rose', 'butter'] },
      { key: 'card_rotation', inferredType: 'range', exampleValues: [-0.8, 0.6, 0.4] },
      { key: 'sticker', inferredType: 'select', exampleValues: ['leaf', 'heart', 'gift'] },
      { key: 'sticker_rotate', inferredType: 'range', exampleValues: [-8, 8] },
    ],
    blockInstances: [
      { number: '01', title: 'Choose your genre', tape_color: 'sage', card_rotation: -0.8, sticker: 'leaf', sticker_rotate: -8 },
      { number: '02', title: 'Choose your date', tape_color: 'rose', card_rotation: 0.6, sticker: 'heart', sticker_rotate: 8 },
      { number: '03', title: 'Unwrap your surprise', tape_color: 'butter', card_rotation: 0.4, sticker: 'gift', sticker_rotate: -8 },
    ],
    defaultContent: { eyebrow: 'How it works · 03 Steps', heading: 'Simple. Surprising. So much more fun.' },
    snippetRefs: ['Sticker', 'Tape'],
  },
];

test('snapToStep snaps invalid step values to nearest valid step', () => {
  assert.equal(snapToStep(0.5, -2, 2, 0.2), 0.4);
  assert.equal(snapToStep(0.7, -2, 2, 0.2), 0.6);
  assert.equal(snapToStep(-0.8, -2, 2, 0.2), -0.8);
  assert.equal(snapToStep(0.1, -2, 2, 0.2), 0.0);
});

test('snapToStep clamps to [min, max]', () => {
  assert.equal(snapToStep(5, -2, 2, 0.2), 2);
  assert.equal(snapToStep(-5, -2, 2, 0.2), -2);
});

test('generates range schema settings from blockShape', () => {
  const stubs = stubSchemas(richSections, catalog);
  const blockSettings = stubs[0].schema.blocks[0].settings;
  const rangeField = blockSettings.find(s => s.id === 'card_rotation');
  assert.ok(rangeField, 'card_rotation should be a schema setting');
  assert.equal(rangeField.type, 'range');
  assert.equal(rangeField.step, 0.2);
  assert.equal(rangeField.default, -0.8);
});

test('generates select schema settings with known options for tape_color', () => {
  const stubs = stubSchemas(richSections, catalog);
  const blockSettings = stubs[0].schema.blocks[0].settings;
  const selectField = blockSettings.find(s => s.id === 'tape_color');
  assert.ok(selectField, 'tape_color should be a schema setting');
  assert.equal(selectField.type, 'select');
  assert.ok(selectField.options.some(o => o.value === 'sage'));
});

test('generates one preset block per blockInstance with step-snapped values', () => {
  const stubs = stubSchemas(richSections, catalog);
  const presetBlocks = stubs[0].schema.presets[0].blocks;
  assert.equal(presetBlocks.length, 3, 'should have 3 preset blocks matching blockInstances');
  assert.equal(presetBlocks[0].settings.tape_color, 'sage');
  assert.equal(presetBlocks[0].settings.card_rotation, -0.8);
});

test('all preset range values are valid steps', () => {
  const stubs = stubSchemas(richSections, catalog);
  const presetBlocks = stubs[0].schema.presets[0].blocks;
  for (const block of presetBlocks) {
    const rot = block.settings.card_rotation;
    const remainder = Math.abs(Math.round(rot / 0.2) * 0.2 - rot);
    assert.ok(remainder < 0.0001, `card_rotation ${rot} is not a valid 0.2 step`);
  }
});

test('stub includes layout metadata', () => {
  const stubs = stubSchemas(richSections, catalog);
  assert.equal(stubs[0].layout.bgColor, 'rgba(217,200,166,0.25)');
  assert.equal(stubs[0].layout.gridCols, '1fr 1fr 1fr');
  assert.ok(stubs[0].layout.snippetRefs.includes('Sticker'));
});

test('stub includes fontMeta with clamp suggestions', () => {
  const stubs = stubSchemas(richSections, catalog);
  assert.ok(stubs[0].fontMeta.h2?.clamp?.startsWith('clamp('));
  assert.equal(stubs[0].fontMeta.h2?.px, 64);
  assert.equal(stubs[0].fontMeta.body?.px, 18);
});

test('default content is used in section-level schema settings', () => {
  const stubs = stubSchemas(richSections, catalog);
  const eyebrowSetting = stubs[0].schema.settings.find(s => s.id === 'eyebrow');
  assert.ok(eyebrowSetting.default.toLowerCase().includes('how'));
});
