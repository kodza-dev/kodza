# Distort Wall

[![Distort Wall, live on kodza.dev](https://kodza.dev/anim/distort-wall/og.jpg)](https://kodza.dev/components/distort-wall/)

A full-screen section paved with your own pictures, drawn in native WebGL as one endless wall that slides on its own. A lens follows the pointer and bends it: Bend, Prism, Wave or Off, with an amount slider.

**[Live demo](https://kodza.dev/components/distort-wall/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-distort-wall.html`](kodza-distort-wall.html) | 3.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-distort-wall.css`](kodza-distort-wall.css) | 24.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-distort-wall.js`](kodza-distort-wall.js) | 24.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-distort-wall.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-distort-wall.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/distort-wall/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Distort Wall to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-distort-wall]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-distort-wall-bg` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-distort-wall-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-distort-wall-muted` | `color-mix(in srgb, var(--kz-distort-wall-fg) 62%, transparent)` |  |
| `--kz-distort-wall-height` | `100svh` |  |
| `--kz-distort-wall-tile` | `200px` |  |
| `--kz-distort-wall-gap` | `12px` |  |
| `--kz-distort-wall-radius` | `calc(8px * var(--kz-radius-scale, 1))` |  |
| `--kz-distort-wall-drift` | `1` |  |
| `--kz-distort-wall-fade` | `0.55` |  |
| `--kz-distort-wall-veil` | `0.92` |  |
| `--kz-distort-wall-panel` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-distort-wall-border` | `color-mix(in srgb, var(--kz-distort-wall-fg) 10%, transparent)` |  |
| `--kz-distort-wall-ink` | `var(--kz-color-accent, var(--kz-distort-wall-fg))` |  |
| `--kz-distort-wall-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-distort-wall-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-amount`, `data-kodza-distort-wall`, `data-mode` (e.g. `bend`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-distort-wall {
    --kz-distort-wall-bg: #0a0a0a;
    --kz-distort-wall-fg: #f2f2f0;
    --kz-distort-wall-muted: rgba(242, 242, 240, 0.62);
    --kz-distort-wall-panel: #161616;
    --kz-distort-wall-border: rgba(255, 255, 255, 0.12);
    --kz-distort-wall-ink: #f2f2f0;
    --kz-distort-wall-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On an effect | `ArrowRight` / `ArrowDown` | Picks the next effect, round and round |
|  | `ArrowLeft` / `ArrowUp` | Picks the previous effect, round and round |
| On the Amount slider | `ArrowRight` / `ArrowUp` | Bends 5% more |
|  | `ArrowLeft` / `ArrowDown` | Bends 5% less |
|  | `Home` / `End` | Flat wall, or the strongest bend |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
