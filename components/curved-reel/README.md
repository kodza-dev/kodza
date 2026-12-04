# Curved Reel

[![Curved Reel, live on kodza.dev](https://kodza.dev/anim/curved-reel/og.jpg)](https://kodza.dev/components/curved-reel/)

A showreel on a curved cinema screen in native WebGL: the edges come towards you in the shade, and the scroll straightens it flat to fill the page while it plays.

**[Live demo](https://kodza.dev/components/curved-reel/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-curved-reel.html`](kodza-curved-reel.html) | 1.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-curved-reel.css`](kodza-curved-reel.css) | 16.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-curved-reel.js`](kodza-curved-reel.js) | 18.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-curved-reel.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-curved-reel.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/curved-reel/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Curved Reel to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-curved-reel]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-curved-reel-fg` | `var(--kz-color-ink, #0a0a0a)` | the labels above the curved screen |
| `--kz-curved-reel-muted` | `color-mix(in srgb, var(--kz-curved-reel-fg) 62%, transparent)` |  |
| `--kz-curved-reel-on-video` | `#0a0a0a` | the caption, on the video: the house reel is light |
| `--kz-curved-reel-placeholder` | `color-mix(in srgb, var(--kz-curved-reel-fg) 7%, transparent)` | before the first picture |
| `--kz-curved-reel-button-bg` | `var(--kz-color-paper, #ffffff)` | Pause / Play, on the video |
| `--kz-curved-reel-button-fg` | `var(--kz-curved-reel-fg)` |  |
| `--kz-curved-reel-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-curved-reel-ratio` | `16 / 9` | the flat video, without WebGL |
| `--kz-curved-reel-length` | `280svh` | the scroll the screen takes to straighten out, screen included |
| `--kz-curved-reel-inset` | `max(16px, 2vw)` | the room around the flat screen |
| `--kz-curved-reel-pad` | `clamp(20px, 3vw, 36px)` |  |
| `--kz-curved-reel-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-curved-reel`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-curved-reel {
    --kz-curved-reel-fg: #f2f2f0;
    --kz-curved-reel-on-video: #f2f2f0;
    --kz-curved-reel-button-bg: #f2f2f0;
    --kz-curved-reel-button-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
