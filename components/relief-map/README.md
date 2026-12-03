# Relief Map

[![Relief Map, live on kodza.dev](https://kodza.dev/anim/relief-map/og.jpg)](https://kodza.dev/components/relief-map/)

A section set in real terrain, in WebGL, lit by the sun over that place at this minute, shadows cast across the ridges. A slider moves the sun; drag or arrows turn the view.

**[Live demo](https://kodza.dev/components/relief-map/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-relief-map.html`](kodza-relief-map.html) | 1.7 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-relief-map.css`](kodza-relief-map.css) | 30.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-relief-map.js`](kodza-relief-map.js) | 67.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-relief-map.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-relief-map.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/relief-map/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Relief Map to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-relief-map]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-relief-map-bg` | `var(--kz-color-page, #f2f2f0)` | the sky, and the haze the ridges fade into |
| `--kz-relief-map-ink` | `var(--kz-color-ink, #0a0a0a)` | text, contour lines, labels |
| `--kz-relief-map-muted` | `color-mix(in srgb, var(--kz-relief-map-ink) 62%, transparent)` |  |
| `--kz-relief-map-lit` | `var(--kz-color-paper, #ffffff)` | a slope facing the sun |
| `--kz-relief-map-shade` | `color-mix(in srgb, var(--kz-relief-map-ink) 58%, var(--kz-relief-map-lit))` | a slope in shadow |
| `--kz-relief-map-lines` | `0.3` | contour lines, 0 to 1: one every 100 m, a stronger one every 500 m |
| `--kz-relief-map-relief` | `1.15` | vertical scale: 1 is true to life |
| `--kz-relief-map-height` | `820px` | the section, on a computer |
| `--kz-relief-map-text` | `640px` | the column of text over the sky |
| `--kz-relief-map-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-relief-map-side` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-kodza-relief-map`, `data-lat` (e.g. `45.8326`, `45.8786`, `45.8420`, `45.8360`), `data-lon` (e.g. `6.8652`, `6.8874`, `6.8450`, `6.8180`), `data-tz` (e.g. `Europe/Paris`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-relief-map {
    --kz-relief-map-bg: #0a0a0a;
    --kz-relief-map-ink: #f2f2f0;
    --kz-relief-map-muted: rgba(242, 242, 240, 0.62);
    --kz-relief-map-lit: #5e5e5a;
    --kz-relief-map-shade: #121212;
    --kz-relief-map-lines: 0.22;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Map | `ArrowLeft` / `ArrowRight` | Turns the view around the summit by 15° |
|  | `ArrowUp` / `ArrowDown` | Raises or lowers the view by 10° |
| Sun | `ArrowLeft` / `ArrowRight` | Moves the sun by 5 minutes |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
