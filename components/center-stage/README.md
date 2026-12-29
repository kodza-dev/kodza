# Center Stage

[![Center Stage, live on kodza.dev](https://kodza.dev/anim/center-stage/og.jpg)](https://kodza.dev/components/center-stage/)

A strip of narrow photos where the one in the middle opens wide. Widths follow the distance to the center, so one photo opens while the other closes. Click, drag, swipe, trackpad or arrow keys, for any number of photos.

**[Live demo](https://kodza.dev/components/center-stage/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-center-stage.html`](kodza-center-stage.html) | 6.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-center-stage.css`](kodza-center-stage.css) | 15.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-center-stage.js`](kodza-center-stage.js) | 17.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-center-stage.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-center-stage.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/center-stage/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Center Stage to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-center-stage]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-center-stage-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-center-stage-muted` | `color-mix(in srgb, var(--kz-center-stage-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-center-stage-bg` | `transparent` |  |
| `--kz-center-stage-button-bg` | `var(--kz-color-accent, var(--kz-center-stage-fg))` |  |
| `--kz-center-stage-button-fg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-center-stage-gutter` | `max(var(--kz-page-gutter, clamp(16px, 4vw, 40px)), calc((100cqi - var(--kz-page-width, 1440px)) / 2))` |  |
| `--kz-center-stage-space` | `32px` | above and below |
| `--kz-center-stage-height` | `clamp(420px, 43cqi, 680px)` | of the photos |
| `--kz-center-stage-height-small` | `clamp(440px, 140cqi, 560px)` | the same, under 900px |
| `--kz-center-stage-wide` | `46cqi` | the photo in the middle |
| `--kz-center-stage-wide-small` | `66cqi` |  |
| `--kz-center-stage-thin` | `max(84px, 5.8cqi)` | the photos at the edges |
| `--kz-center-stage-thin-small` | `34px` |  |
| `--kz-center-stage-gap` | `12px` |  |
| `--kz-center-stage-gap-small` | `8px` |  |
| `--kz-center-stage-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-center-stage-title-size` | `clamp(26px, 2.5cqi, 36px)` |  |
| `--kz-center-stage-text-size` | `16px` |  |

- Attributes: `data-kodza-center-stage`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-center-stage {
    --kz-center-stage-fg: #ffffff;
    --kz-center-stage-button-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the arrows | `ArrowRight` | Opens the next photo |
|  | `ArrowLeft` | Goes back to the previous photo |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
