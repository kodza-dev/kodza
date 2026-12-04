# Drag Wall

[![Drag Wall, live on kodza.dev](https://kodza.dev/anim/drag-wall/og.jpg)](https://kodza.dev/components/drag-wall/)

A wall of projects bigger than the screen that you drag in every direction, with inertia. It repeats without a seam, steps back while it travels, and a click opens a picture from its tile.

**[Live demo](https://kodza.dev/components/drag-wall/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-drag-wall.html`](kodza-drag-wall.html) | 12.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-drag-wall.css`](kodza-drag-wall.css) | 36.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-drag-wall.js`](kodza-drag-wall.js) | 39.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-drag-wall.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-drag-wall.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/drag-wall/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Drag Wall to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-drag-wall]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-drag-wall-height` | `100svh` | the wall's height once it runs: the screen, or a px value |
| `--kz-drag-wall-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-drag-wall-bg` | `var(--kz-color-page, #f2f2f0)` | behind an open picture |
| `--kz-drag-wall-chip` | `var(--kz-color-paper, #fff)` | the chips and Close |
| `--kz-drag-wall-dim` | `color-mix(in srgb, var(--kz-drag-wall-ink) 62%, transparent)` |  |
| `--kz-drag-wall-line` | `color-mix(in srgb, var(--kz-drag-wall-ink) 10%, transparent)` |  |
| `--kz-drag-wall-rule` | `color-mix(in srgb, var(--kz-drag-wall-ink) 24%, transparent)` | the lines between an open project's details |
| `--kz-drag-wall-empty` | `color-mix(in srgb, var(--kz-drag-wall-ink) 8%, transparent)` | a tile before its picture |
| `--kz-drag-wall-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |
| `--kz-drag-wall-radius` | `calc(10px * var(--kz-radius-scale, 1))` |  |
| `--kz-drag-wall-photo-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-drag-wall-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-drag-wall-panel` | `clamp(280px, 28cqi, 400px)` | the text column beside an open picture, on a wall 900px wide or more |
| `--kz-drag-wall-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-drag-wall-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |

- Attributes: `data-kodza-drag-wall`, `data-step` (e.g. `-1`, `1`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-drag-wall {
    --kz-drag-wall-ink: #f2f2f0;
    --kz-drag-wall-bg: #0a0a0a;
    --kz-drag-wall-chip: #161616;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the open project | `ArrowLeft` / `ArrowRight` | Shows the previous or next project |
|  | `Escape` | Puts the picture back in its tile |
| On the buttons | `Enter` / `Space` | Presses it: previous, next or Close |
| On the wall | `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` | Throws the wall that way |
|  | `Enter` / `Space` | Opens the project in the middle |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
