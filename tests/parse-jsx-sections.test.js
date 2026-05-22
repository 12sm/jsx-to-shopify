'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseJsxSections } = require('../scripts/lib/parse-jsx-sections');
const fs = require('node:fs');
const path = require('node:path');

const jsx = fs.readFileSync(path.join(__dirname, 'fixtures/sample-section.jsx'), 'utf8');

test('finds named component exports', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const names = sections.map(s => s.componentName);
  assert.ok(names.includes('HavenHero'), 'should find HavenHero');
  assert.ok(names.includes('HavenProcess'), 'should find HavenProcess');
});

test('detects repeating patterns via .map()', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const hero = sections.find(s => s.componentName === 'HavenHero');
  assert.ok(hero.hasRepeatingBlocks, 'HavenHero uses .map() so it has blocks');
});

test('detects image usage', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const hero = sections.find(s => s.componentName === 'HavenHero');
  assert.ok(hero.contentTypes.includes('image'));
});

test('detects heading and body content', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const hero = sections.find(s => s.componentName === 'HavenHero');
  assert.ok(hero.contentTypes.includes('heading'));
  assert.ok(hero.contentTypes.includes('body'));
});

test('records source file path', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  assert.ok(sections.every(s => s.sourcePath === 'sample-section.jsx'));
});

test('filters out utility components that lack a <section> tag', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const names = sections.map(s => s.componentName);
  assert.ok(!names.includes('Tape'), 'Tape should be filtered (no <section>)');
});

test('extracts h1 fontSize from inline style', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const hero = sections.find(s => s.componentName === 'HavenHero');
  assert.equal(hero.fontSizes.h1, 88);
});

test('extracts h2 fontSize from inline style', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.equal(process.fontSizes.h2, 64);
});

test('extracts body fontSize from outside .map()', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.equal(process.fontSizes.body, 18);
});

test('extracts blockTitle fontSize from inside .map()', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.equal(process.fontSizes.blockTitle, 28);
});

test('extracts section background color', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.ok(process.bgColor && process.bgColor.includes('rgba'), `expected rgba bgColor, got: ${process.bgColor}`);
});

test('extracts grid template columns', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.equal(process.gridCols, '1fr 1fr 1fr');
});

test('extracts block shape with correct inferred types', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  const rotField = process.blockShape.find(f => f.key === 'card_rotation');
  assert.ok(rotField, 'card_rotation should be in blockShape');
  assert.equal(rotField.inferredType, 'range');
  const colorField = process.blockShape.find(f => f.key === 'tape_color');
  assert.ok(colorField, 'tape_color should be in blockShape');
  assert.equal(colorField.inferredType, 'select');
});

test('extracts all block instances from array', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.equal(process.blockInstances.length, 3);
  assert.equal(process.blockInstances[0].number, '01');
  assert.equal(process.blockInstances[1].tape_color, 'rose');
});

test('extracts snippet refs from JSX', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.ok(process.snippetRefs.includes('Sticker'));
});

test('extracts default content from headings and eyebrow', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  assert.ok(process.defaultContent.eyebrow?.toLowerCase().includes('how'));
  assert.ok(process.defaultContent.heading?.toLowerCase().includes('simple'));
});

test('collects all example values for block shape fields', () => {
  const sections = parseJsxSections(jsx, 'sample-section.jsx');
  const process = sections.find(s => s.componentName === 'HavenProcess');
  const tapeField = process.blockShape.find(f => f.key === 'tape_color');
  assert.ok(tapeField.exampleValues.includes('sage'));
  assert.ok(tapeField.exampleValues.includes('rose'));
  assert.ok(tapeField.exampleValues.includes('butter'));
});
