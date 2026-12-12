# Dither Develop

[![Dither Develop, live on kodza.dev](https://kodza.dev/anim/dither-develop/og.jpg)](https://kodza.dev/components/dither-develop/)

A cover hero that develops like a print in the tray: a 1-bit dither, darks first, then the real HTML. Drawn into WebGL by the browser (html-in-canvas, Chrome 157+).

**[Live demo](https://kodza.dev/components/dither-develop/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-dither-develop.html`](kodza-dither-develop.html) | 1.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-dither-develop.css`](kodza-dither-develop.css) | 16.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-dither-develop.js`](kodza-dither-develop.js) | 17.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-dither-develop.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-dither-develop.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/dither-develop/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Dither Develop to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-dither-develop]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-dither-develop-sheet` | `var(--kz-color-paper, #ffffff)` | the blank sheet it starts from |
| `--kz-dither-develop-dot` | `var(--kz-color-ink, #0a0a0a)` | the 1-bit dots |
| `--kz-dither-develop-dots` | `120` | dots across the hero at the coarsest grain |
| `--kz-dither-develop-duration` | `2.4s` | from blank sheet to real page |
| `--kz-dither-develop-light` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-dither-develop-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-dither-develop-dim` | `color-mix(in srgb, var(--kz-dither-develop-light) 80%, transparent)` |  |
| `--kz-dither-develop-faint` | `color-mix(in srgb, var(--kz-dither-develop-light) clamp(0%, var(--kz-text-muted, 62%) + 8%, 100%), transparent)` |  |
| `--kz-dither-develop-glass` | `color-mix(in srgb, var(--kz-dither-develop-light) 14%, transparent)` |  |
| `--kz-dither-develop-shade` | `rgba(10, 10, 10, 0.8)` |  |
| `--kz-dither-develop-height` | `clamp(560px, 54vw, 800px)` |  |
| `--kz-dither-develop-gutter` | `clamp(12px, 2vw, 24px)` |  |
| `--kz-dither-develop-pad` | `clamp(24px, 4.5vw, 64px)` |  |
| `--kz-dither-develop-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-dither-develop-position` | `50% 50%` |  |
| `--kz-dither-develop-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-dither-develop-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-dither-develop`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-dither-develop {
    --kz-dither-develop-sheet: #161616;
    --kz-dither-develop-dot: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
