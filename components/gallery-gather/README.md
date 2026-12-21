# Gallery Gather

[![Gallery Gather, live on kodza.dev](https://kodza.dev/anim/gallery-gather/og.jpg)](https://kodza.dev/components/gallery-gather/)

A full-screen picture shrinks into the middle cell of a three by three grid while the section is pinned and scrolled, and the eight other pictures slide in from the edges, the sides first, then the corners.

**[Live demo](https://kodza.dev/components/gallery-gather/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-gallery-gather.html`](kodza-gallery-gather.html) | 1.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-gallery-gather.css`](kodza-gallery-gather.css) | 7.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-gallery-gather.js`](kodza-gallery-gather.js) | 10.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-gallery-gather.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-gallery-gather.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/gallery-gather/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Gallery Gather to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-gallery-gather` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-gallery-gather-bg` | `var(--kz-color-page, #f2f2f0)` | the background the grid lands on |
| `--kz-gallery-gather-caption` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-gallery-gather-blend` | `difference` |  |
| `--kz-gallery-gather-gap` | `16px` | the space between two pictures of the grid |
| `--kz-gallery-gather-radius` | `calc(12px * var(--kz-radius-scale, 1))` | the corners of the pictures in the grid |
| `--kz-gallery-gather-length` | `300svh` | how long the section stays pinned, its own screen included |
| `--kz-gallery-gather-width` | `var(--kz-page-width, 1440px)` | the widest the grid gets, without the script |
| `--kz-gallery-gather-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-gallery-gather {
    --kz-gallery-gather-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
