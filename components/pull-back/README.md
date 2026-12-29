# Pull Back

[![Pull Back, live on kodza.dev](https://kodza.dev/anim/pull-back/og.jpg)](https://kodza.dev/components/pull-back/)

A full-frame photo gallery that steps back to change photo: the frame shrinks, its neighbours come into view, the strip slides by one, and the next photo fills the screen. Arrows, swipe or arrow keys.

**[Live demo](https://kodza.dev/components/pull-back/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-pull-back.html`](kodza-pull-back.html) | 3.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-pull-back.css`](kodza-pull-back.css) | 14.5 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-pull-back.js`](kodza-pull-back.js) | 18.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-pull-back.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-pull-back.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/pull-back/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Pull Back to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-pull-back]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-pull-back-height` | `clamp(560px, 100svh, 880px)` |  |
| `--kz-pull-back-gutter` | `max(var(--kz-page-gutter, clamp(16px, 4vw, 40px)), calc((100cqi - var(--kz-page-width, 1440px)) / 2))` |  |
| `--kz-pull-back-fg` | `var(--kz-color-ink, #0a0a0a)` | the controls, off the photos |
| `--kz-pull-back-bg` | `var(--kz-color-page, #f2f2f0)` | what the step back uncovers |
| `--kz-pull-back-width` | `60%` | a photo seen from further away |
| `--kz-pull-back-tall` | `62%` | its height |
| `--kz-pull-back-gap` | `24px` |  |
| `--kz-pull-back-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-pull-back-title-size` | `clamp(76px, 11cqi, 160px)` |  |
| `--kz-pull-back-title-scale` | `0.5` | the title, seen from further away |
| `--kz-pull-back-base` | `36px` | under the title |
| `--kz-pull-back-bottom` | `40px` | under the controls |
| `--kz-pull-back-on-dark` | `#ffffff` | title and controls over a dark photo |
| `--kz-pull-back-on-light` | `#0a0a0a` | over a pale one |
| `--kz-pull-back-shade` | `0%` | a veil under the text, for a busy photo: try 50% |

- Attributes: `data-kodza-pull-back`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-pull-back {
    --kz-pull-back-fg: #ffffff;
    --kz-pull-back-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the arrows | `ArrowRight` | Steps back and goes to the next photo |
|  | `ArrowLeft` | Steps back and goes to the previous photo |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
