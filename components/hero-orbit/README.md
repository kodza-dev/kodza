# Hero Orbit

[![Hero Orbit, live on kodza.dev](https://kodza.dev/anim/hero-orbit/og.jpg)](https://kodza.dev/components/hero-orbit/)

The title in the middle, your pictures orbiting it in 3D: they swing in front and behind, blur with distance, lean toward the pointer and spin faster as you scroll. The title is painted in difference.

**[Live demo](https://kodza.dev/components/hero-orbit/)** · Hero · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-hero-orbit.html`](kodza-hero-orbit.html) | 2.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-hero-orbit.css`](kodza-hero-orbit.css) | 16.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-hero-orbit.js`](kodza-hero-orbit.js) | 16.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-hero-orbit.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-hero-orbit.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/hero-orbit/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Hero Orbit to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-hero-orbit]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-hero-orbit-bg` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-hero-orbit-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-hero-orbit-paper` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-hero-orbit-dim` | `color-mix(in srgb, var(--kz-hero-orbit-ink) 62%, transparent)` |  |
| `--kz-hero-orbit-soft` | `color-mix(in srgb, var(--kz-hero-orbit-ink) 7%, transparent)` |  |
| `--kz-hero-orbit-blend` | `difference` |  |
| `--kz-hero-orbit-title` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-hero-orbit-height` | `clamp(640px, 100svh, 980px)` |  |
| `--kz-hero-orbit-card` | `clamp(104px, 12vw, 180px)` |  |
| `--kz-hero-orbit-radius` | `calc(10px * var(--kz-radius-scale, 1))` |  |
| `--kz-hero-orbit-depth` | `1400px` |  |
| `--kz-hero-orbit-blur` | `6` |  |
| `--kz-hero-orbit-speed` | `1` |  |
| `--kz-hero-orbit-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-hero-orbit-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-hero-orbit-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-hero-orbit`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-hero-orbit {
    --kz-hero-orbit-bg: #0a0a0a;
    --kz-hero-orbit-ink: #f2f2f0;
    --kz-hero-orbit-paper: #0a0a0a;
    --kz-hero-orbit-dim: rgba(242, 242, 240, 0.62);
    --kz-hero-orbit-soft: rgba(255, 255, 255, 0.1);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
