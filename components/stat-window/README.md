# Stat Window

[![Stat Window, live on kodza.dev](https://kodza.dev/anim/stat-window/og.jpg)](https://kodza.dev/components/stat-window/)

Big figures in columns: point at one and a photo rises into its column, the figure turning light exactly at the photo's edge, while the last photo leaves through the top.

**[Live demo](https://kodza.dev/components/stat-window/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-stat-window.html`](kodza-stat-window.html) | 1.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-stat-window.css`](kodza-stat-window.css) | 9.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-stat-window.js`](kodza-stat-window.js) | 9.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-stat-window.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-stat-window.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/stat-window/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Stat Window to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-stat-window` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-stat-window-bg` | `var(--kz-color-page, #f2f2f0)` | the background of the section |
| `--kz-stat-window-fg` | `var(--kz-color-ink, #0a0a0a)` | the figures, the words and the rules |
| `--kz-stat-window-muted` | `var(--kz-text-muted, 62%)` | the share of ink in the label and the words |
| `--kz-stat-window-on-photo` | `#f2f2f0` | the figure and its words over a photo |
| `--kz-stat-window-veil` | `rgba(10, 10, 10, 0.62)` | the shade at the foot of a photo, under the words (a lighter one at the top, under the label) |
| `--kz-stat-window-height` | `460px` | the height of a column |
| `--kz-stat-window-height-small` | `340px` | …when the columns stack, on a narrow screen |
| `--kz-stat-window-width` | `var(--kz-page-width, 1440px)` | the widest the row gets |
| `--kz-stat-window-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-stat-window {
    --kz-stat-window-bg: #0a0a0a;
    --kz-stat-window-fg: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
