# Zoom Through

[![Zoom Through, live on kodza.dev](https://kodza.dev/anim/zoom-through/og.jpg)](https://kodza.dev/components/zoom-through/)

A word cut out of the page, a photo behind it: scroll dives through one of its letters until the photo fills the screen, then the title rises line by line. The letter is picked from the glyphs.

**[Live demo](https://kodza.dev/components/zoom-through/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-zoom-through.html`](kodza-zoom-through.html) | 1.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-zoom-through.css`](kodza-zoom-through.css) | 12.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-zoom-through.js`](kodza-zoom-through.js) | 17.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-zoom-through.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-zoom-through.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/zoom-through/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Zoom Through to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-zoom-through]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-zoom-through-distance` | `220svh` |  |
| `--kz-zoom-through-ground` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-zoom-through-on-ground` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-zoom-through-on-image` | `#ffffff` |  |
| `--kz-zoom-through-scrim` | `linear-gradient(to bottom, rgba(10, 10, 10, 0) 38%, rgba(10, 10, 10, 0.72))` |  |
| `--kz-zoom-through-focus` | `50% 50%` |  |
| `--kz-zoom-through-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-zoom-through-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-zoom-through-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |
| `--kz-zoom-through-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-into`, `data-kodza-zoom-through`, `data-letter`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-zoom-through {
    --kz-zoom-through-ground: #0a0a0a;
    --kz-zoom-through-on-ground: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
