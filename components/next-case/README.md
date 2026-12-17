# Next Case

[![Next Case, live on kodza.dev](https://kodza.dev/anim/next-case/og.jpg)](https://kodza.dev/components/next-case/)

The end of a project page: the next project's picture opens to full screen on scroll while its huge name turns light where the picture passes. A link all along.

**[Live demo](https://kodza.dev/components/next-case/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-next-case.html`](kodza-next-case.html) | 1.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-next-case.css`](kodza-next-case.css) | 15.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-next-case.js`](kodza-next-case.js) | 15.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-next-case.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-next-case.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/next-case/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Next Case to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-next-case]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-next-case-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-next-case-dim` | `color-mix(in srgb, var(--kz-next-case-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-next-case-bg` | `transparent` |  |
| `--kz-next-case-light` | `#f2f2f0` | the words over the picture, both themes |
| `--kz-next-case-shade` | `rgba(10, 10, 10, 0.72)` | the readability veil, at its darkest (bottom) |
| `--kz-next-case-shade-top` | `rgba(10, 10, 10, 0.4)` |  |
| `--kz-next-case-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-next-case-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-next-case-pad-y` | `clamp(24px, 3.4vw, 44px)` |  |
| `--kz-next-case-top` | `0px` | height of a fixed site header: the scene pins under it |
| `--kz-next-case-distance` | `160svh` | how long the scene stays pinned |
| `--kz-next-case-thumb` | `clamp(220px, 24cqi, 400px)` | the picture's width at rest |
| `--kz-next-case-ratio` | `3 / 2` |  |
| `--kz-next-case-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-next-case-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |
| `--kz-next-case-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-auto`, `data-kodza-next-case`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-next-case {
    --kz-next-case-ink: #f2f2f0;
    --kz-next-case-dim: rgba(242, 242, 240, 0.64);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
