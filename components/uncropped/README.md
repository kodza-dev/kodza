# Uncropped

[![Uncropped, live on kodza.dev](https://kodza.dev/anim/uncropped/og.jpg)](https://kodza.dev/components/uncropped/)

A photo gallery where the frame takes the shape of each photo: panorama, square or portrait, always shown whole. Its edges, name and counter glide to the next format. Click, drag, swipe or arrow keys.

**[Live demo](https://kodza.dev/components/uncropped/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-uncropped.html`](kodza-uncropped.html) | 4.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-uncropped.css`](kodza-uncropped.css) | 11.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-uncropped.js`](kodza-uncropped.js) | 16.4 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-uncropped.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-uncropped.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/uncropped/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Uncropped to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-uncropped]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-uncropped-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-uncropped-muted` | `color-mix(in srgb, var(--kz-uncropped-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-uncropped-bg` | `transparent` |  |
| `--kz-uncropped-button-bg` | `var(--kz-color-accent, var(--kz-uncropped-fg))` |  |
| `--kz-uncropped-button-fg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-uncropped-gutter` | `max(var(--kz-page-gutter, clamp(16px, 4vw, 40px)), calc((100cqi - var(--kz-page-width, 1440px)) / 2))` |  |
| `--kz-uncropped-height` | `clamp(420px, 48cqi, 700px)` | of the tallest photo |
| `--kz-uncropped-height-small` | `clamp(320px, 114cqi, 760px)` | the same, under 900px |
| `--kz-uncropped-top` | `40px` | above the tallest photo |
| `--kz-uncropped-foot` | `88px` | below it: name, counter and arrows |
| `--kz-uncropped-gap` | `16px` | between two photos on the move |
| `--kz-uncropped-radius` | `0px` | 0 keeps the corners of the photos too |
| `--kz-uncropped-text-size` | `16px` |  |

- Attributes: `data-kodza-uncropped`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-uncropped {
    --kz-uncropped-fg: #ffffff;
    --kz-uncropped-button-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the arrows | `ArrowRight` | Shows the next photo |
|  | `ArrowLeft` | Goes back to the previous photo |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
