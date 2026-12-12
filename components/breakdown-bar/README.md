# Breakdown Bar

[![Breakdown Bar, live on kodza.dev](https://kodza.dev/anim/breakdown-bar/og.jpg)](https://kodza.dev/components/breakdown-bar/)

A single bar cut into parts, drawn from a table: it unrolls as the sum counts up, a part steps out when pointed at, and data-total shows what is left.

**[Live demo](https://kodza.dev/components/breakdown-bar/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-breakdown-bar.html`](kodza-breakdown-bar.html) | 0.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-breakdown-bar.css`](kodza-breakdown-bar.css) | 37.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-breakdown-bar.js`](kodza-breakdown-bar.js) | 22.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-breakdown-bar.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-breakdown-bar.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/breakdown-bar/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Breakdown Bar to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-breakdown-bar` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-breakdown-bar-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-breakdown-bar-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-breakdown-bar-muted` | `color-mix(in srgb, var(--kz-breakdown-bar-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-breakdown-bar-border` | `color-mix(in srgb, var(--kz-breakdown-bar-fg) 10%, transparent)` |  |
| `--kz-breakdown-bar-grid` | `color-mix(in srgb, var(--kz-breakdown-bar-fg) 8%, transparent)` | the lines between rows |
| `--kz-breakdown-bar-fill` | `var(--kz-color-accent, var(--kz-breakdown-bar-fg))` | the first part; the next ones are paler shades of it |
| `--kz-breakdown-bar-height` | `44px` | the bar |
| `--kz-breakdown-bar-gap` | `2px` | between two parts |
| `--kz-breakdown-bar-lift` | `6px` | how far a part steps out of the bar |
| `--kz-breakdown-bar-dim` | `0.32` | the other parts, while one is pointed at |
| `--kz-breakdown-bar-pad` | `28px` |  |
| `--kz-breakdown-bar-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-breakdown-bar-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-i`, `data-source` (e.g. `Source: the calendar. It does not round down.`), `data-total`, `data-value`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-breakdown-bar {
    --kz-breakdown-bar-bg: #161616;
    --kz-breakdown-bar-fg: #f2f2f0;
    --kz-breakdown-bar-muted: rgba(242, 242, 240, 0.6);
    --kz-breakdown-bar-border: rgba(255, 255, 255, 0.12);
    --kz-breakdown-bar-grid: rgba(255, 255, 255, 0.08);
    --kz-breakdown-bar-fill: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the chart | `ArrowRight` / `ArrowDown` | Next part, read out with its value and share |
|  | `ArrowLeft` / `ArrowUp` | Previous part |
|  | `Home` / `End` | First or last part |
|  | `Escape` | Back to the sum |
| On the switch | `ArrowRight` / `ArrowLeft` | Chart or Table |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
