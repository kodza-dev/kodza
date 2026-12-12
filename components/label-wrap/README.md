# Label Wrap

[![Label Wrap, live on kodza.dev](https://kodza.dev/anim/label-wrap/og.jpg)](https://kodza.dev/components/label-wrap/)

A product label in real HTML, wrapped around a jar, a can or a bottle that spins, follows a drag and turns to the name as it is typed. Drawn into WebGL by the browser (html-in-canvas, Chrome 157+).

**[Live demo](https://kodza.dev/components/label-wrap/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-label-wrap.html`](kodza-label-wrap.html) | 1.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-label-wrap.css`](kodza-label-wrap.css) | 13.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-label-wrap.js`](kodza-label-wrap.js) | 36.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-label-wrap.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-label-wrap.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/label-wrap/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Label Wrap to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-label-wrap]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-label-wrap-fg` | `var(--kz-color-ink, #0a0a0a)` | the field under the object |
| `--kz-label-wrap-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-label-wrap-muted` | `color-mix(in srgb, var(--kz-label-wrap-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-label-wrap-line` | `color-mix(in srgb, var(--kz-label-wrap-fg) 14%, transparent)` |  |
| `--kz-label-wrap-line-hover` | `color-mix(in srgb, var(--kz-label-wrap-fg) 30%, transparent)` |  |
| `--kz-label-wrap-halo` | `color-mix(in srgb, var(--kz-label-wrap-fg) 4%, transparent)` |  |
| `--kz-label-wrap-label-ink` | `var(--kz-color-ink, #0a0a0a)` | the printed label |
| `--kz-label-wrap-label-paper` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-label-wrap-body` | `#1d1d1c` | the glazed jar, the bottle's glass |
| `--kz-label-wrap-metal` | `#c9c9c5` | the can, the bottle's cap |
| `--kz-label-wrap-wax` | `#ebe8e1` |  |
| `--kz-label-wrap-shadow` | `0.34` | the darkest of the ground shadow, 0 to 1 |
| `--kz-label-wrap-label-width` | `640px` | sets the object's size: it wraps this width |
| `--kz-label-wrap-label-height` | `190px` |  |
| `--kz-label-wrap-height` | `440px` | the stage the object turns in |
| `--kz-label-wrap-field-width` | `var(--kz-field-width, 320px)` |  |
| `--kz-label-wrap-field-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-label-wrap-duration` | `0.4s` |  |
| `--kz-label-wrap-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-inputs`, `data-kodza-label-wrap`, `data-kodza-label-wrap-input`, `data-kodza-label-wrap-slot`, `data-shape` (e.g. `can`, `bottle`, `jar`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-label-wrap {
    --kz-label-wrap-fg: #f2f2f0;
    --kz-label-wrap-bg: #161616;
    --kz-label-wrap-line: rgba(255, 255, 255, 0.12);
    --kz-label-wrap-line-hover: rgba(255, 255, 255, 0.28);
    --kz-label-wrap-halo: rgba(255, 255, 255, 0.06);
    --kz-label-wrap-label-ink: #0a0a0a;
    --kz-label-wrap-label-paper: #ffffff;
    --kz-label-wrap-shadow: 0.6;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the object | `ArrowLeft` / `ArrowRight` | Turns the object a twelfth of a turn |
|  | `Home` | Brings the name back to the front |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
