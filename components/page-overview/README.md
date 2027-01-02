# Page Overview

[![Page Overview, live on kodza.dev](https://kodza.dev/anim/page-overview/og.jpg)](https://kodza.dev/components/page-overview/)

A button that shows the whole page at once: every section backs away into its own tile, named and in order. Pick one and the page closes in on it.

**[Live demo](https://kodza.dev/components/page-overview/)** · Navigation · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-page-overview.html`](kodza-page-overview.html) | 0.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-page-overview.css`](kodza-page-overview.css) | 11.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-page-overview.js`](kodza-page-overview.js) | 22.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-page-overview.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-page-overview.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/page-overview/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Page Overview to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-page-overview]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-overview-fg` | `var(--kz-color-ink, #0a0a0a)` | names, rings and the button |
| `--kz-overview-page` | `var(--kz-color-page, #ffffff)` | under a section, when nothing behind it has a colour |
| `--kz-overview-back` | `color-mix(in srgb, var(--kz-overview-fg) 13%, var(--kz-overview-page))` | behind the tiles |
| `--kz-overview-bg` | `var(--kz-color-accent, var(--kz-overview-fg))` | the button |
| `--kz-overview-on-bg` | `var(--kz-color-on-accent, var(--kz-overview-page))` |  |
| `--kz-overview-radius` | `calc(12px * var(--kz-radius-scale, 1))` | the corners of a tile |
| `--kz-overview-height` | `52px` |  |
| `--kz-overview-bottom` | `24px` | from the button to the bottom of the screen |
| `--kz-overview-layer` | `90` | z-index: above what the page pins, its header aside |
| `--kz-overview-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-overview-roll` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-kodza-page-overview`, `data-overview`, `data-sections`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-page-overview {
    --kz-overview-fg: #f2f2f0;
    --kz-overview-page: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Shows the whole page, or goes back to it |
| On the tiles | `ArrowRight` / `ArrowLeft` | Next or previous section |
|  | `ArrowDown` / `ArrowUp` | The section below or above |
|  | `Home` / `End` | First or last section |
|  | `Enter` / `Space` | Goes to that section |
|  | `PageUp` / `PageDown` | Held back, the page stays put |
| Anywhere, while it's open | `Escape` | Back to where you were, focus on the button |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
