# Index Split

[![Index Split, live on kodza.dev](https://kodza.dev/anim/index-split/og.jpg)](https://kodza.dev/components/index-split/)

A project index that splits open at the row you pick: rows above leave by the top, rows below by the bottom, the thumbnail grows into a full cover and the name becomes its title. Close or Escape plays it back.

**[Live demo](https://kodza.dev/components/index-split/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-index-split.html`](kodza-index-split.html) | 6.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-index-split.css`](kodza-index-split.css) | 20.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-index-split.js`](kodza-index-split.js) | 14.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-index-split.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-index-split.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/index-split/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Index Split to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-index-split]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-index-split-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-index-split-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-index-split-dim` | `color-mix(in srgb, var(--kz-index-split-ink) 62%, transparent)` |  |
| `--kz-index-split-border` | `color-mix(in srgb, var(--kz-index-split-ink) 10%, transparent)` |  |
| `--kz-index-split-rule` | `color-mix(in srgb, var(--kz-index-split-ink) 8%, transparent)` |  |
| `--kz-index-split-placeholder` | `color-mix(in srgb, var(--kz-index-split-ink) 8%, transparent)` | behind a thumbnail while it loads |
| `--kz-index-split-on-image` | `#f2f2f0` | the words on the open cover |
| `--kz-index-split-close-fg` | `#0a0a0a` | the word on the Close pill, which takes --kz-index-split-on-image |
| `--kz-index-split-veil-top` | `rgba(10, 10, 10, 0.45)` | darkens the top of the cover, under its labels |
| `--kz-index-split-veil-bottom` | `rgba(10, 10, 10, 0.7)` | and the bottom, under the title |
| `--kz-index-split-height` | `clamp(540px, 56cqi, 600px)` | the least height of the index, and so of the cover |
| `--kz-index-split-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-index-split-thumb-radius` | `calc(8px * var(--kz-radius-scale, 1))` |  |
| `--kz-index-split-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Attributes: `data-kodza-index-split`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-index-split {
    --kz-index-split-ink: #f2f2f0;
    --kz-index-split-bg: #161616;
    --kz-index-split-border: rgba(255, 255, 255, 0.12);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a project | `Enter` / `Space` | Opens it, focus on Close |
| In the open project | `Escape` | Closes it, focus back on its row |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
