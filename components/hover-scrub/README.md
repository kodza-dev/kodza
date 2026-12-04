# Hover Scrub

[![Hover Scrub, live on kodza.dev](https://kodza.dev/anim/hover-scrub/og.jpg)](https://kodza.dev/components/hover-scrub/)

A project card whose video follows the pointer instead of playing. A ▶ pill with the length rolls to a counter, the track fills, and the video eases back to the start on leave.

**[Live demo](https://kodza.dev/components/hover-scrub/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-hover-scrub.html`](kodza-hover-scrub.html) | 3.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-hover-scrub.css`](kodza-hover-scrub.css) | 9.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-hover-scrub.js`](kodza-hover-scrub.js) | 12.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-hover-scrub.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-hover-scrub.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/hover-scrub/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Hover Scrub to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-hover-scrub]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-hover-scrub-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-hover-scrub-muted` | `color-mix(in srgb, var(--kz-hover-scrub-ink) 62%, transparent)` |  |
| `--kz-hover-scrub-line` | `color-mix(in srgb, var(--kz-hover-scrub-ink) 10%, transparent)` |  |
| `--kz-hover-scrub-base` | `#161616` |  |
| `--kz-hover-scrub-on-video` | `#f2f2f0` |  |
| `--kz-hover-scrub-track` | `color-mix(in srgb, var(--kz-hover-scrub-on-video) 22%, transparent)` |  |
| `--kz-hover-scrub-pill-scrim` | `rgba(10, 10, 10, 0.62)` |  |
| `--kz-hover-scrub-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-hover-scrub-ratio` | `4 / 3` |  |
| `--kz-hover-scrub-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-hover-scrub-roll` | `calc(0.45s * var(--kz-motion-scale, 1))` |  |
| `--kz-hover-scrub-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-hover-scrub`, `data-src` (e.g. `https://kodza.dev/media/kz-scrub-house.mp4`, `https://kodza.dev/media/kz-scrub-arch.mp4`, `https://kodza.dev/media/kz-scrub-float.mp4`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-hover-scrub {
    --kz-hover-scrub-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a card | `ArrowLeft` / `ArrowRight` | Steps the video back or forward, a twelfth of it at a time |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
