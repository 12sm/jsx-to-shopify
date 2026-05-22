# jsx-to-shopify

A Node.js pipeline that analyzes a React/JSX design prototype and produces a structured JSON summary that Claude Code uses to port the prototype into a custom Shopify Liquid theme.

## What it does

Given a prototype folder containing:
- `styles.css` — design tokens (colors, fonts, spacing)
- `*.jsx` — React components with section structure, layout, and default content
- `*.csv` — Shopify product/collection CSV exports (optional)
- `assets/` — images and other static files

The pipeline produces `_conversion-summary.json` containing:

| Field | Description |
|---|---|
| `tokens` | Colors, fonts, spacing extracted from CSS |
| `sections` | Section metadata: font sizes, grid columns, background colors, block shapes, snippet refs, default content |
| `sections[].schema` | Stubbed Shopify schema — settings, blocks, and presets auto-derived from JSX |
| `catalog` | Product and collection data from Shopify CSV exports |
| `assets` | Inventory of local vs. external assets |

Claude Code reads this summary at the start of a theme build session and uses it to make informed decisions about each section's Liquid markup, scoped CSS, and schema settings — rather than guessing from scratch.

## Usage

```bash
node scripts/convert.js <path-to-prototype-folder>
```

This writes `_conversion-summary.json` into the prototype folder. The sibling `theme/` directory is where the Shopify theme will be built.

**Example:**
```
my-project/
  prototype/          ← pass this path to the script
    styles.css
    sections-top.jsx
    sections-mid.jsx
    products.csv
    assets/
  theme/              ← Dawn fork gets scaffolded here automatically
```

```bash
node scripts/convert.js ./my-project/prototype
```

Then open Claude Code inside `my-project/` and run the Shopify theme conversion workflow.

## Pipeline steps

```
0  scaffold-dawn    Clone Dawn, strip default styles, clear index.json
1  load-catalog     Parse product/collection CSVs → catalog object
2  extract-tokens   Parse CSS custom properties → colors, fonts, spacing
3  extract-sections Parse JSX components → section metadata + block data
4  extract-assets   Inventory images/fonts → local vs. external
5  stub-schemas     Generate Shopify schema stubs from section metadata
```

## Schema stub generation

The `stub-schemas` step produces a ready-to-use schema for each section:

- **Settings** — `richtext` for fields with HTML/italics, `text` for plain strings, `image_picker`, `url`, `range` with correct Haven-style min/max/step for rotation fields, `select` with predefined color options
- **Blocks** — one block type per repeating JSX element (e.g., steps, genre cards, tier cards), with settings inferred from the block's data shape
- **Presets** — one preset block per actual JSX instance, with values snapped to valid range steps

## JSX conventions the parser understands

The parser is regex-based (no AST). It works best when your prototype follows these patterns:

- Components containing `<section` are treated as page sections; others (utilities, primitives) are filtered out
- Block data lives in a `const items = [{ key: value, ... }, ...]` array near the top of the component
- Design tokens are referenced as `'var(--token-name)'` or `{ color: 'var(--terracotta)' }`
- Grid columns use `gridTemplateColumns` inline style
- Font sizes use `fontSize: 56` (numeric, in pixels)

## Running tests

```bash
npm test
```

61 tests across 10 files covering every module.

## Requirements

- Node.js ≥ 18 (uses `node:test`, `node:fs`, `node:path`)
- No runtime dependencies

## License

MIT
