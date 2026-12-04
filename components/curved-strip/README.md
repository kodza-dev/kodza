# Curved Strip

[![Curved Strip, live on kodza.dev](https://kodza.dev/anim/curved-strip/og.jpg)](https://kodza.dev/components/curved-strip/)

A row of photos set inside a curved wall in native WebGL: it rises in from the middle, glides on its own, follows a drag with inertia, and the middle photo's caption rolls in underneath.

**[Live demo](https://kodza.dev/components/curved-strip/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-curved-strip.html`](kodza-curved-strip.html) | 5.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-curved-strip.css`](kodza-curved-strip.css) | 23.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-curved-strip.js`](kodza-curved-strip.js) | 37.4 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-curved-strip.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-curved-strip.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/curved-strip/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Curved Strip to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-curved-strip]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-curved-strip-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-curved-strip-muted` | `color-mix(in srgb, var(--kz-curved-strip-fg) 62%, transparent)` |  |
| `--kz-curved-strip-ink` | `var(--kz-color-accent, var(--kz-curved-strip-fg))` | the arrows |
| `--kz-curved-strip-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-curved-strip-placeholder` | `color-mix(in srgb, var(--kz-curved-strip-fg) 7%, transparent)` | before a photo loads |
| `--kz-curved-strip-height` | `clamp(240px, 28cqi, 460px)` | the row's height: the photos on the sides reach it |
| `--kz-curved-strip-ratio` | `4 / 5` | every photo's frame, cropped to fit |
| `--kz-curved-strip-gap` | `16px` |  |
| `--kz-curved-strip-radius` | `calc(14px * var(--kz-radius-scale, 1))` |  |
| `--kz-curved-strip-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-curved-strip-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-curved-strip`, `data-text-drag` (e.g. `Drag`), `data-text-next` (e.g. `Next photo`), `data-text-prev` (e.g. `Previous photo`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-curved-strip {
    --kz-curved-strip-fg: #f2f2f0;
    --kz-curved-strip-ink: #f2f2f0;
    --kz-curved-strip-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the row | `ArrowRight` / `ArrowLeft` | Next or previous photo, to the middle |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
