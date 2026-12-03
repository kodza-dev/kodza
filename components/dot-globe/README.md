# Dot Globe

[![Dot Globe, live on kodza.dev](https://kodza.dev/anim/dot-globe/og.jpg)](https://kodza.dev/components/dot-globe/)

A section beside a WebGL globe in fine dots (or dashes, halftone, pixels), shaded by the real sun. It turns from place to place with each local time, and follows a drag or the arrow keys. A plain list without WebGL.

**[Live demo](https://kodza.dev/components/dot-globe/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-dot-globe.html`](kodza-dot-globe.html) | 1.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-dot-globe.css`](kodza-dot-globe.css) | 18.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-dot-globe.js`](kodza-dot-globe.js) | 32.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-dot-globe.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-dot-globe.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/dot-globe/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Dot Globe to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-dot-globe]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-dot-globe-bg` | `var(--kz-color-page, #f2f2f0)` | the paper |
| `--kz-dot-globe-ink` | `var(--kz-color-ink, #0a0a0a)` | the dots, the text, the button |
| `--kz-dot-globe-muted` | `color-mix(in srgb, var(--kz-dot-globe-ink) 62%, transparent)` |  |
| `--kz-dot-globe-size` | `600px` | the globe's box, labels around it included |
| `--kz-dot-globe-gap` | `6.5px` | from one dot of land to the next, facing you |
| `--kz-dot-globe-dot` | `1.25px` | dot radius, facing you |
| `--kz-dot-globe-day` | `0.85` | land in daylight, 0 to 1 |
| `--kz-dot-globe-night` | `0.42` | land at night |
| `--kz-dot-globe-back` | `0.07` | the far side, seen through |
| `--kz-dot-globe-width` | `var(--kz-page-width, 1440px)` | the text column and the globe |
| `--kz-dot-globe-side` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-kodza-dot-globe`, `data-lat` (e.g. `49.49`, `-23.55`, `49.28`, `34.69`), `data-lon` (e.g. `0.11`, `-46.63`, `-123.12`, `135.50`), `data-style`, `data-tz` (e.g. `Europe/Paris`, `America/Sao_Paulo`, `America/Vancouver`, `Asia/Tokyo`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-dot-globe {
    --kz-dot-globe-bg: #0a0a0a;
    --kz-dot-globe-ink: #f2f2f0;
    --kz-dot-globe-muted: rgba(242, 242, 240, 0.62);
    --kz-dot-globe-day: 0.9;
    --kz-dot-globe-night: 0.28;
    --kz-dot-globe-back: 0.08;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Globe | `ArrowLeft` / `ArrowRight` | Turns the globe by 15° |
|  | `ArrowUp` / `ArrowDown` | Tilts it by 10°, towards a pole |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
