# Roll Away

[![Roll Away, live on kodza.dev](https://kodza.dev/anim/roll-away/og.jpg)](https://kodza.dev/components/roll-away/)

A project poster that rolls itself up from its bottom edge as the page scrolls, shows its paper back and casts a shadow on the brief it was hiding. Native WebGL, printed from the real poster.

**[Live demo](https://kodza.dev/components/roll-away/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-roll-away.html`](kodza-roll-away.html) | 1.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-roll-away.css`](kodza-roll-away.css) | 22.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-roll-away.js`](kodza-roll-away.js) | 26.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-roll-away.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-roll-away.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/roll-away/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Roll Away to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-roll-away]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-roll-away-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-roll-away-dim` | `color-mix(in srgb, var(--kz-roll-away-ink) 62%, transparent)` |  |
| `--kz-roll-away-text` | `color-mix(in srgb, var(--kz-roll-away-ink) 74%, transparent)` |  |
| `--kz-roll-away-rule` | `color-mix(in srgb, var(--kz-roll-away-ink) 14%, transparent)` |  |
| `--kz-roll-away-placeholder` | `color-mix(in srgb, var(--kz-roll-away-ink) 8%, transparent)` | behind the picture while it loads |
| `--kz-roll-away-on-image` | `#f2f2f0` | the words printed on the picture |
| `--kz-roll-away-veil-top` | `rgba(10, 10, 10, 0.38)` | darkens the top of the picture under its labels |
| `--kz-roll-away-veil-bottom` | `rgba(10, 10, 10, 0.62)` | and the bottom, under the name |
| `--kz-roll-away-back` | `var(--kz-color-paper, #f1f1ee)` | the back of the poster, seen as it rolls |
| `--kz-roll-away-shadow` | `rgba(10, 10, 10, 0.42)` | the shadow the roll casts on the brief |
| `--kz-roll-away-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-roll-away-inset` | `max(16px, 2vw)` | the poster's margin inside the screen; 0px for full bleed |
| `--kz-roll-away-height` | `clamp(360px, 70svh, 820px)` | the poster's height when nothing pins |
| `--kz-roll-away-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-roll-away-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-roll-away-top` | `0px` | height of a fixed site header: the scene pins under it |
| `--kz-roll-away-distance` | `200svh` | how long the scroll takes to roll the poster away |
| `--kz-roll-away-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Attributes: `data-kodza-roll-away`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-roll-away {
    --kz-roll-away-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
