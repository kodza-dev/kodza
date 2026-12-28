# Table Filter

[![Table Filter, live on kodza.dev](https://kodza.dev/anim/table-filter/og.jpg)](https://kodza.dev/components/table-filter/)

Filters a table you already have. Each column title opens the list of its values with their count, the other rows slide away, and the total adds up again.

**[Live demo](https://kodza.dev/components/table-filter/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-table-filter.html`](kodza-table-filter.html) | 4.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-table-filter.css`](kodza-table-filter.css) | 31.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-table-filter.js`](kodza-table-filter.js) | 22.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-table-filter.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-table-filter.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/table-filter/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Table Filter to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-table-filter` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-table-filter-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-table-filter-muted` | `color-mix(in srgb, var(--kz-table-filter-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-table-filter-card` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-table-filter-line` | `color-mix(in srgb, var(--kz-table-filter-fg) 12%, var(--kz-table-filter-card))` |  |
| `--kz-table-filter-tint` | `color-mix(in srgb, var(--kz-table-filter-fg) 8%, transparent)` | a title under the pointer, a value under it |
| `--kz-table-filter-accent` | `var(--kz-color-accent, var(--kz-table-filter-fg))` | a filtered column, the late pill |
| `--kz-table-filter-on-accent` | `var(--kz-color-on-accent, var(--kz-table-filter-card))` |  |
| `--kz-table-filter-shadow` | `0 20px 44px -14px rgba(0, 0, 0, 0.3)` | under the menu |
| `--kz-table-filter-width` | `min(1080px, var(--kz-page-width, 1440px))` |  |
| `--kz-table-filter-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | 0px inside a column that has its own margins |
| `--kz-table-filter-space` | `88px` | above and below |
| `--kz-table-filter-table` | `680px` | narrower than this, the table scrolls sideways |
| `--kz-table-filter-row` | `52px` |  |
| `--kz-table-filter-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-filter`, `data-locale`, `data-sum`, `data-text-all` (e.g. `{total} invoices`), `data-value`
- Events: `kodza:filter`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-table-filter {
    --kz-table-filter-fg: #f2f2f0;
    --kz-table-filter-card: #1a1a1a;
    --kz-table-filter-line: color-mix(in srgb, #f2f2f0 16%, #1a1a1a);
    --kz-table-filter-shadow: 0 20px 44px -10px #000000;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a column title | `Enter` / `Space` | Opens or closes the values of the column |
|  | `ArrowDown` | Opens the values, on the one picked |
| In the values | `ArrowDown` / `ArrowUp` | Next or previous value, round and round |
|  | `Home` / `End` | First or last value |
|  | `Enter` / `Space` | Picks the value or lets it go |
|  | `Escape` | Closes the values, back on the title |
|  | `Tab` | Closes the values, on to the next title |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
