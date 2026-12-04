# Infinite Zoom

[![Infinite Zoom, live on kodza.dev](https://kodza.dev/anim/infinite-zoom/og.jpg)](https://kodza.dev/components/infinite-zoom/)

Your pictures drawn one inside the window of the last on one canvas: scroll and the camera dives from room to room while the section holds the screen. Optional loop, or an autoplay card with a pause button.

**[Live demo](https://kodza.dev/components/infinite-zoom/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-infinite-zoom.html`](kodza-infinite-zoom.html) | 3.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-infinite-zoom.css`](kodza-infinite-zoom.css) | 25.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-infinite-zoom.js`](kodza-infinite-zoom.js) | 21.4 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-infinite-zoom.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-infinite-zoom.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/infinite-zoom/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Infinite Zoom to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-infinite-zoom]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-infinite-zoom-distance` | `90svh` |  |
| `--kz-infinite-zoom-hold` | `40svh` |  |
| `--kz-infinite-zoom-backdrop` | `#0a0a0a` |  |
| `--kz-infinite-zoom-on-image` | `#ffffff` |  |
| `--kz-infinite-zoom-veil` | `linear-gradient(to top, rgba(10, 10, 10, 0.74), rgba(10, 10, 10, 0.42) 30%, rgba(10, 10, 10, 0) 60%)` |  |
| `--kz-infinite-zoom-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-infinite-zoom-muted` | `color-mix(in srgb, var(--kz-infinite-zoom-ink) 68%, transparent)` |  |
| `--kz-infinite-zoom-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-infinite-zoom-card-width` | `min(1100px, var(--kz-page-width, 1440px))` |  |
| `--kz-infinite-zoom-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-infinite-zoom-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-infinite-zoom-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Modifiers: `.kodza-infinite-zoom--card`
- Attributes: `data-autoplay`, `data-kodza-infinite-zoom`, `data-loop`, `data-seconds`, `data-window` (e.g. `0.353086 0.281481 0.333333 0.333333`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-infinite-zoom {
    --kz-infinite-zoom-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the pause button (data-autoplay) | `Enter` / `Space` | Pauses the dive, or starts it again |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
