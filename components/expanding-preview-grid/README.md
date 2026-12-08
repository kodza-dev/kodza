# Expanding Preview Grid

[![Expanding Preview Grid, live on kodza.dev](https://kodza.dev/anim/expanding-preview-grid/og.jpg)](https://kodza.dev/components/expanding-preview-grid/)

A grid of projects where a click opens a detail card under its row: the card unrolls, a notch points at the picture, the rows below slide down, and a project of the same row swaps in place.

**[Live demo](https://kodza.dev/components/expanding-preview-grid/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-expanding-preview-grid.html`](kodza-expanding-preview-grid.html) | 6.7 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-expanding-preview-grid.css`](kodza-expanding-preview-grid.css) | 25.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-expanding-preview-grid.js`](kodza-expanding-preview-grid.js) | 16.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-expanding-preview-grid.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-expanding-preview-grid.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/expanding-preview-grid/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Expanding Preview Grid to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-preview-grid` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-preview-grid-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-preview-grid-muted` | `color-mix(in srgb, var(--kz-preview-grid-ink) 62%, transparent)` | the small labels |
| `--kz-preview-grid-body` | `color-mix(in srgb, var(--kz-preview-grid-ink) 74%, transparent)` | the project's text |
| `--kz-preview-grid-line` | `color-mix(in srgb, var(--kz-preview-grid-ink) 10%, transparent)` | the card's border and hairline |
| `--kz-preview-grid-soft` | `color-mix(in srgb, var(--kz-preview-grid-ink) 8%, transparent)` | behind a picture while it loads |
| `--kz-preview-grid-card` | `var(--kz-color-paper, #ffffff)` | the open card |
| `--kz-preview-grid-button` | `var(--kz-color-accent, var(--kz-preview-grid-ink))` | the project link |
| `--kz-preview-grid-on-button` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-preview-grid-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-preview-grid-width` | `min(1040px, var(--kz-page-width, 1440px))` |  |
| `--kz-preview-grid-columns` | `3` | from 640px of screen |
| `--kz-preview-grid-columns-small` | `2` | under 640px |
| `--kz-preview-grid-ratio` | `4 / 3` | every thumbnail's frame |
| `--kz-preview-grid-dim` | `0.45` | the other projects while one is open |
| `--kz-preview-grid-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-preview-grid-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-preview-grid {
    --kz-preview-grid-ink: #f2f2f0;
    --kz-preview-grid-muted: rgba(242, 242, 240, 0.62);
    --kz-preview-grid-body: rgba(242, 242, 240, 0.74);
    --kz-preview-grid-line: rgba(255, 255, 255, 0.12);
    --kz-preview-grid-soft: rgba(255, 255, 255, 0.08);
    --kz-preview-grid-card: #161616;
    --kz-preview-grid-button: #f2f2f0;
    --kz-preview-grid-on-button: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a project | `Enter` / `Space` | Opens its card under the row, or closes it |
| Anywhere in the grid, while a card is open | `Escape` | Closes the card, focus back on the project |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
