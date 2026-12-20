# Unit Chart

[![Unit Chart, live on kodza.dev](https://kodza.dev/anim/unit-chart/og.jpg)](https://kodza.dev/components/unit-chart/)

A unit chart drawn from a real table: one square per unit, and when the year changes only the squares that change hands travel, one by one, to their new block. The table is one click away.

**[Live demo](https://kodza.dev/components/unit-chart/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-unit-chart.html`](kodza-unit-chart.html) | 0.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-unit-chart.css`](kodza-unit-chart.css) | 34.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-unit-chart.js`](kodza-unit-chart.js) | 32.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-unit-chart.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-unit-chart.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/unit-chart/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Unit Chart to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-unit-chart` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-unit-chart-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-unit-chart-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-unit-chart-muted` | `color-mix(in srgb, var(--kz-unit-chart-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-unit-chart-border` | `color-mix(in srgb, var(--kz-unit-chart-fg) 10%, transparent)` |  |
| `--kz-unit-chart-line` | `color-mix(in srgb, var(--kz-unit-chart-fg) 8%, transparent)` | the rules of the table and the legend |
| `--kz-unit-chart-bar` | `var(--kz-color-accent, var(--kz-unit-chart-fg))` | the pill of the year switch |
| `--kz-unit-chart-on-bar` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-unit-chart-fill` | `var(--kz-color-accent, var(--kz-unit-chart-fg))` | the squares, toned down block by block |
| `--kz-unit-chart-tone-1` | `var(--kz-unit-chart-fill)` |  |
| `--kz-unit-chart-tone-2` | `color-mix(in srgb, var(--kz-unit-chart-fill) 58%, var(--kz-unit-chart-bg))` |  |
| `--kz-unit-chart-tone-3` | `color-mix(in srgb, var(--kz-unit-chart-fill) 30%, var(--kz-unit-chart-bg))` |  |
| `--kz-unit-chart-tone-4` | `color-mix(in srgb, var(--kz-unit-chart-fill) 16%, var(--kz-unit-chart-bg))` |  |
| `--kz-unit-chart-tone-5` | `color-mix(in srgb, var(--kz-unit-chart-fill) 8%, var(--kz-unit-chart-bg))` |  |
| `--kz-unit-chart-dim` | `0.22` | the opacity of the other blocks while one is read |
| `--kz-unit-chart-square` | `calc(3px * var(--kz-radius-scale, 1))` | the corner of a square |
| `--kz-unit-chart-pad` | `28px` |  |
| `--kz-unit-chart-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-unit-chart-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-g` (e.g. `0`, `1`, `2`, `3`, `4`), `data-source` (e.g. `Source: audited accounts, 2023 to 2025.`), `data-units`, `data-value`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-unit-chart {
    --kz-unit-chart-bg: #161616;
    --kz-unit-chart-fg: #f2f2f0;
    --kz-unit-chart-muted: rgba(242, 242, 240, 0.6);
    --kz-unit-chart-border: rgba(255, 255, 255, 0.12);
    --kz-unit-chart-line: rgba(255, 255, 255, 0.08);
    --kz-unit-chart-bar: #f2f2f0;
    --kz-unit-chart-on-bar: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the chart | `ArrowRight` / `ArrowDown` | Next block, read out with its value |
|  | `ArrowLeft` / `ArrowUp` | Previous block |
|  | `Home` / `End` | First or last block |
|  | `Escape` | Lets go of the block |
| On a switch | `ArrowRight` / `ArrowDown` / `ArrowLeft` / `ArrowUp` | Next or previous option: year, or Chart and Table |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
