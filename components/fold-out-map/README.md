# Fold-Out Map

[![Fold-Out Map, live on kodza.dev](https://kodza.dev/anim/fold-out-map/og.jpg)](https://kodza.dev/components/fold-out-map/)

An address that unfolds into a paper map, panel by panel, down to the pin on your door. The map is a picture you bring (an OpenStreetMap export works, with its credit), not a live map. A second click folds it back.

**[Live demo](https://kodza.dev/components/fold-out-map/)** · Contact · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-fold-out-map.html`](kodza-fold-out-map.html) | 1.7 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-fold-out-map.css`](kodza-fold-out-map.css) | 27.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-fold-out-map.js`](kodza-fold-out-map.js) | 21.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-fold-out-map.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-fold-out-map.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/fold-out-map/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Fold-Out Map to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-fold-out-map` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-fold-out-map-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-fold-out-map-bg` | `var(--kz-color-paper, #ffffff)` | the edge of the paper, the ring of the pin |
| `--kz-fold-out-map-accent` | `var(--kz-color-accent, var(--kz-fold-out-map-fg))` | button and pin |
| `--kz-fold-out-map-on-accent` | `var(--kz-color-on-accent, var(--kz-fold-out-map-bg))` |  |
| `--kz-fold-out-map-cover` | `var(--kz-color-ink, #121212)` | the printed back of the paper |
| `--kz-fold-out-map-cover-fg` | `var(--kz-color-page, #f7f7f5)` |  |
| `--kz-fold-out-map-line` | `color-mix(in srgb, var(--kz-fold-out-map-fg) 27%, var(--kz-fold-out-map-bg))` | the folded sheets under the cover |
| `--kz-fold-out-map-crease` | `0.075` | how dark the creases stay, 0 to 1 |
| `--kz-fold-out-map-shadow` | `rgba(10, 10, 10, 0.34)` |  |
| `--kz-fold-out-map-width` | `min(1200px, var(--kz-page-width, 1440px))` |  |
| `--kz-fold-out-map-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-fold-out-map-pad-y` | `clamp(56px, 8vw, 88px)` |  |
| `--kz-fold-out-map-details` | `244px` | the column of the address |
| `--kz-fold-out-map-gap` | `44px` |  |
| `--kz-fold-out-map-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-place` (e.g. `Le Havre`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-fold-out-map {
    --kz-fold-out-map-fg: #f5f5f3;
    --kz-fold-out-map-bg: #171717;
    --kz-fold-out-map-cover: #f2f2f0;
    --kz-fold-out-map-cover-fg: #0a0a0a;
    --kz-fold-out-map-line: #4b4b49;
    --kz-fold-out-map-crease: 0.15;
    --kz-fold-out-map-shadow: rgba(0, 0, 0, 0.8);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the map button | `Enter` | Unfolds the map, or folds it back, even halfway through |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
