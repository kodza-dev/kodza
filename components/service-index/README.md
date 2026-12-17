# Service Index

[![Service Index, live on kodza.dev](https://kodza.dev/anim/service-index/og.jpg)](https://kodza.dev/components/service-index/)

An agency's services all in sight: large numbered rows on hairlines, each a link to its service page with a ↗, the deliverables as pills on the right.

**[Live demo](https://kodza.dev/components/service-index/)** · Feature sections · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-service-index.html`](kodza-service-index.html) | 2.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-service-index.css`](kodza-service-index.css) | 20.5 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-service-index.js`](kodza-service-index.js) | 10.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-service-index.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-service-index.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/service-index/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Service Index to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-service-index` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-service-index-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-service-index-dim` | `color-mix(in srgb, var(--kz-service-index-ink) clamp(0%, var(--kz-text-muted, 62%) + 4%, 100%), transparent)` |  |
| `--kz-service-index-faint` | `color-mix(in srgb, var(--kz-service-index-ink) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-service-index-line` | `color-mix(in srgb, var(--kz-service-index-ink) 12%, transparent)` | the hairlines and the outlines of the pills |
| `--kz-service-index-bg` | `transparent` |  |
| `--kz-service-index-width` | `var(--kz-page-width, 1440px)` | the content column: the page's, set by the site |
| `--kz-service-index-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |
| `--kz-service-index-pad-top` | `clamp(56px, 7vw, 112px)` |  |
| `--kz-service-index-pad-bottom` | `clamp(56px, 7vw, 112px)` |  |
| `--kz-service-index-size` | `clamp(28px, 3.4vw, 44px)` | the title |
| `--kz-service-index-name` | `clamp(24px, 3.4cqi, 44px)` | the name of a service |
| `--kz-service-index-index` | `clamp(44px, 9cqi, 132px)` | the column of the numbers |
| `--kz-service-index-gap` | `clamp(16px, 2.4cqi, 32px)` |  |
| `--kz-service-index-tags` | `420px` | how wide the pills of a row can spread before they wrap |
| `--kz-service-index-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-service-index-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-service-index {
    --kz-service-index-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
