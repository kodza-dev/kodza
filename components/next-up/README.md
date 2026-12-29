# Next Up

[![Next Up, live on kodza.dev](https://kodza.dev/anim/next-up/og.jpg)](https://kodza.dev/components/next-up/)

A full-frame photo slider where the next photos wait in a row of small cards. The first card grows to fill the frame, and its name becomes the headline. Arrows, swipe, arrow keys, or a click on a card.

**[Live demo](https://kodza.dev/components/next-up/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-next-up.html`](kodza-next-up.html) | 4.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-next-up.css`](kodza-next-up.css) | 16.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-next-up.js`](kodza-next-up.js) | 17.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-next-up.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-next-up.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/next-up/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Next Up to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-next-up]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-next-up-height` | `clamp(560px, 100svh, 880px)` |  |
| `--kz-next-up-gutter` | `max(var(--kz-page-gutter, clamp(16px, 4vw, 40px)), calc((100cqi - var(--kz-page-width, 1440px)) / 2))` |  |
| `--kz-next-up-bottom` | `40px` | under the cards and the headline |
| `--kz-next-up-top` | `20px` | above the controls, on a phone |
| `--kz-next-up-card-width` | `188px` |  |
| `--kz-next-up-card-ratio` | `0.8` | width / height |
| `--kz-next-up-gap` | `14px` |  |
| `--kz-next-up-shown` | `3.6` | cards in view before the edge cuts the row |
| `--kz-next-up-inset` | `16px` | around the name, in its card |
| `--kz-next-up-radius` | `calc(14px * var(--kz-radius-scale, 1))` |  |
| `--kz-next-up-title-size` | `clamp(72px, 10cqi, 148px)` |  |
| `--kz-next-up-name-size` | `15px` | the same title, in its card |
| `--kz-next-up-text-size` | `18px` |  |
| `--kz-next-up-on-dark` | `#ffffff` | title and controls over a dark photo |
| `--kz-next-up-on-light` | `#0a0a0a` | over a pale one |
| `--kz-next-up-shade` | `0%` | a veil under the text, for a busy photo: try 50% |

- Attributes: `data-kodza-next-up`

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the arrows | `ArrowRight` | Opens the next photo |
|  | `ArrowLeft` | Goes back to the previous photo |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
