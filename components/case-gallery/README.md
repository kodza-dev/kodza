# Case Gallery

[![Case Gallery, live on kodza.dev](https://kodza.dev/anim/case-gallery/og.jpg)](https://kodza.dev/components/case-gallery/)

The image section of a project page: full-width, paired or offset pictures with numbered captions, a sticky thumbnail rail and a fullscreen viewer.

**[Live demo](https://kodza.dev/components/case-gallery/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-case-gallery.html`](kodza-case-gallery.html) | 4.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-case-gallery.css`](kodza-case-gallery.css) | 31.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-case-gallery.js`](kodza-case-gallery.js) | 27.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-case-gallery.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-case-gallery.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/case-gallery/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Case Gallery to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-case-gallery]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-case-gallery-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-case-gallery-dim` | `color-mix(in srgb, var(--kz-case-gallery-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-case-gallery-placeholder` | `color-mix(in srgb, var(--kz-case-gallery-ink) 6%, transparent)` |  |
| `--kz-case-gallery-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-case-gallery-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-case-gallery-gap` | `clamp(14px, 2vw, 28px)` |  |
| `--kz-case-gallery-row-gap` | `clamp(40px, 6vw, 96px)` |  |
| `--kz-case-gallery-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-case-gallery-thumb` | `52px` |  |
| `--kz-case-gallery-pale` | `0.3` |  |
| `--kz-case-gallery-top` | `24px` |  |
| `--kz-case-gallery-counter-bg` | `var(--kz-case-gallery-ink)` |  |
| `--kz-case-gallery-counter-fg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-case-gallery-viewer-bg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-case-gallery-viewer-fg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-case-gallery-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-case-gallery-duration` | `900ms` |  |
| `--kz-case-gallery-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |

- Attributes: `data-dir`, `data-full` (e.g. `https://kodza.dev/media/iz-facade.webp`, `https://kodza.dev/media/iz-court.webp`, `https://kodza.dev/media/iz-hall.webp`, `https://kodza.dev/media/kz-columns-2400.webp`, `https://kodza.dev/media/kz-arch-2400.webp`, `https://kodza.dev/media/iz-stair.webp`), `data-kodza-case-gallery`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-case-gallery {
    --kz-case-gallery-ink: #f2f2f0;
    --kz-case-gallery-dim: rgba(242, 242, 240, 0.62);
    --kz-case-gallery-placeholder: rgba(255, 255, 255, 0.06);
    --kz-case-gallery-counter-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a thumbnail of the rail | `Enter` | Glides to its picture and moves the focus onto it |
| In the viewer | `ArrowRight` / `ArrowLeft` | Next or previous picture, round and round |
|  | `Escape` | Closes it, the picture flies back to its place |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
