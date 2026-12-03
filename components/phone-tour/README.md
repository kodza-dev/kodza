# Phone Tour

[![Phone Tour, live on kodza.dev](https://kodza.dev/anim/phone-tour/og.jpg)](https://kodza.dev/components/phone-tour/)

A product tour pinned to the scroll: a WebGL phone slides to a new screen at each stop, lights the part a caption talks about and links them with a wire.

**[Live demo](https://kodza.dev/components/phone-tour/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-phone-tour.html`](kodza-phone-tour.html) | 3.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-phone-tour.css`](kodza-phone-tour.css) | 22.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-phone-tour.js`](kodza-phone-tour.js) | 39.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-phone-tour.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-phone-tour.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/phone-tour/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Phone Tour to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-phone-tour]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-phone-tour-bg` | `var(--kz-color-page, #f2f2f0)` | the paper |
| `--kz-phone-tour-ink` | `var(--kz-color-ink, #0a0a0a)` | the text and the wire |
| `--kz-phone-tour-muted` | `color-mix(in srgb, var(--kz-phone-tour-ink) 62%, transparent)` |  |
| `--kz-phone-tour-wire` | `color-mix(in srgb, var(--kz-phone-tour-ink) 70%, transparent)` |  |
| `--kz-phone-tour-numeral` | `var(--kz-phone-tour-ink)` | the big stop number facing the caption |
| `--kz-phone-tour-body` | `#1d1d1c` | the shell and its metal edge |
| `--kz-phone-tour-shine` | `1` | reflections on the metal and the glass, 0 to 1 |
| `--kz-phone-tour-height` | `max(560px, 100vh)` | the pinned view |
| `--kz-phone-tour-step` | `clamp(420px, 70vh, 820px)` | the scroll each stop holds |
| `--kz-phone-tour-stage` | `min(84vh, 820px)` | the phone's height |
| `--kz-phone-tour-stage-small` | `min(52vh, 440px)` | the same, under 760 px wide |
| `--kz-phone-tour-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-phone-tour-side` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-area` (e.g. `0.046,0.419,0.954,0.453`, `0.046,0.345,0.95,0.409`, `0.041,0.35,0.797,0.398`, `0.046,0.521,0.954,0.703`), `data-kodza-phone-tour`, `data-point` (e.g. `0.046,0.436`, `0.95,0.377`, `0.041,0.374`, `0.954,0.612`), `data-side` (e.g. `right`, `left`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-phone-tour {
    --kz-phone-tour-bg: #0a0a0a;
    --kz-phone-tour-ink: #f2f2f0;
    --kz-phone-tour-muted: rgba(242, 242, 240, 0.62);
    --kz-phone-tour-body: #3a3a38;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
