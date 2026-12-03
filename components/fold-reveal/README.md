# Fold Reveal

[![Fold Reveal, live on kodza.dev](https://kodza.dev/anim/fold-reveal/og.jpg)](https://kodza.dev/components/fold-reveal/)

A folding phone pinned to the scroll, built in CSS 3D at its real size: it turns, then opens, and the same page reflows from the cover screen to the wide inner screen, its width and media query read out below.

**[Live demo](https://kodza.dev/components/fold-reveal/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-fold-reveal.html`](kodza-fold-reveal.html) | 2.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-fold-reveal.css`](kodza-fold-reveal.css) | 39.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-fold-reveal.js`](kodza-fold-reveal.js) | 21.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-fold-reveal.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-fold-reveal.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/fold-reveal/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Fold Reveal to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-fold-reveal]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-fold-reveal-bg` | `var(--kz-color-page, #f2f2f0)` | the paper |
| `--kz-fold-reveal-ink` | `var(--kz-color-ink, #0a0a0a)` | the title, the lead, the readout |
| `--kz-fold-reveal-muted` | `color-mix(in srgb, var(--kz-fold-reveal-ink) 62%, transparent)` |  |
| `--kz-fold-reveal-body` | `#2e2e32` | the phone's shell: back, frame and hinge (read by the script) |
| `--kz-fold-reveal-floor` | `rgba(0, 0, 0, 0.3)` | its shadow on the ground |
| `--kz-fold-reveal-screen` | `#fafaf8` | the page on its screens |
| `--kz-fold-reveal-screen-ink` | `var(--kz-color-ink, #0a0a0a)` | that page's text |
| `--kz-fold-reveal-screen-card` | `var(--kz-color-paper, #ffffff)` | that page's cards |
| `--kz-fold-reveal-corner` | `72px` | the shell's corner: a real object, it doesn't follow --kz-radius-scale |
| `--kz-fold-reveal-height` | `max(560px, 100vh)` | the pinned view |
| `--kz-fold-reveal-run` | `clamp(2000px, 400vh, 4000px)` | the scroll it holds while it turns and opens |
| `--kz-fold-reveal-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-fold-reveal-side` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-kodza-fold-reveal`, `data-part` (e.g. `nav`, `title`, `text`, `button`, `image`, `card`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-fold-reveal {
    --kz-fold-reveal-bg: #0a0a0a;
    --kz-fold-reveal-ink: #f2f2f0;
    --kz-fold-reveal-muted: rgba(242, 242, 240, 0.62);
    --kz-fold-reveal-body: #c9c9c6;
    --kz-fold-reveal-floor: rgba(0, 0, 0, 0.9);
    --kz-fold-reveal-screen: #111111;
    --kz-fold-reveal-screen-ink: #f2f2f0;
    --kz-fold-reveal-screen-card: #1a1a1a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
