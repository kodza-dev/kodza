# Halftone Develop

[![Halftone Develop, live on kodza.dev](https://kodza.dev/anim/halftone-develop/og.jpg)](https://kodza.dev/components/halftone-develop/)

A picture that comes in as a 45° halftone screen: the dots grow as it enters, get finer as it rises, and it develops into the photo. Native WebGL.

**[Live demo](https://kodza.dev/components/halftone-develop/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-halftone-develop.html`](kodza-halftone-develop.html) | 0.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-halftone-develop.css`](kodza-halftone-develop.css) | 7.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-halftone-develop.js`](kodza-halftone-develop.js) | 20.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-halftone-develop.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-halftone-develop.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/halftone-develop/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Halftone Develop to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-halftone-develop]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-halftone-develop-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-halftone-develop-paper` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-halftone-develop-cell` | `11px` |  |
| `--kz-halftone-develop-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-halftone-develop-placeholder` | `color-mix(in srgb, var(--kz-halftone-develop-ink) 6%, transparent)` |  |
| `--kz-halftone-develop-caption` | `color-mix(in srgb, var(--kz-halftone-develop-ink) 62%, transparent)` |  |
| `--kz-halftone-develop-caption-gap` | `12px` |  |

- Attributes: `data-kodza-halftone-develop`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-halftone-develop {
    --kz-halftone-develop-ink: #f2f2f0;
    --kz-halftone-develop-paper: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
