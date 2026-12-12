# Tilt Card

[![Tilt Card, live on kodza.dev](https://kodza.dev/anim/tilt-card/og.jpg)](https://kodza.dev/components/tilt-card/)

A card that leans towards the pointer on a spring, with its picture sliding underneath, a soft glare and layers that rise at different depths. It settles back when the pointer leaves.

**[Live demo](https://kodza.dev/components/tilt-card/)** · Cards · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-tilt-card.html`](kodza-tilt-card.html) | 1.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-tilt-card.css`](kodza-tilt-card.css) | 15.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-tilt-card.js`](kodza-tilt-card.js) | 9.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-tilt-card.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-tilt-card.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/tilt-card/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Tilt Card to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-tilt-card` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-tilt-card-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-tilt-card-bg` | `var(--kz-color-paper, #ffffff)` | the --text card |
| `--kz-tilt-card-muted` | `color-mix(in srgb, var(--kz-tilt-card-fg) clamp(0%, var(--kz-text-muted, 62%) + 6%, 100%), transparent)` |  |
| `--kz-tilt-card-border` | `color-mix(in srgb, var(--kz-tilt-card-fg) 10%, transparent)` |  |
| `--kz-tilt-card-placeholder` | `color-mix(in srgb, var(--kz-tilt-card-fg) 8%, transparent)` | behind the picture while it loads |
| `--kz-tilt-card-ring` | `var(--kz-tilt-card-fg)` |  |
| `--kz-tilt-card-on-image` | `#f2f2f0` | the caption, always on the picture |
| `--kz-tilt-card-glare` | `rgba(255, 255, 255, 0.3)` | the reflection on the picture |
| `--kz-tilt-card-glare-flat` | `rgba(255, 255, 255, 0.09)` | the reflection on the --text card |
| `--kz-tilt-card-shadow` | `rgba(0, 0, 0, 0.55)` |  |
| `--kz-tilt-card-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-tilt-card-ratio` | `4 / 5` | the picture |
| `--kz-tilt-card-perspective` | `1000px` | smaller = a stronger lean |
| `--kz-tilt-card-lift` | `18px` | how far the card comes toward you |
| `--kz-tilt-card-depth` | `46px` | how far the title floats in front of the picture, once lifted |
| `--kz-tilt-card-parallax` | `6%` | the picture's spare edge, room for it to slide |

- Modifiers: `.kodza-tilt-card--text`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-tilt-card {
    --kz-tilt-card-fg: #f2f2f0;
    --kz-tilt-card-bg: #161616;
    --kz-tilt-card-border: rgba(255, 255, 255, 0.12);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
