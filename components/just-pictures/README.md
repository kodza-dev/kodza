# Just Pictures

[![Just Pictures, live on kodza.dev](https://kodza.dev/anim/just-pictures/og.jpg)](https://kodza.dev/components/just-pictures/)

A button takes the text of an article away and gathers all its pictures into one wall, each one whole. Click a picture and the text rises back, line by line, on the passage about it. The article stays as it is.

**[Live demo](https://kodza.dev/components/just-pictures/)** · Blog & news · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-just-pictures.html`](kodza-just-pictures.html) | 5.7 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-just-pictures.css`](kodza-just-pictures.css) | 10.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-just-pictures.js`](kodza-just-pictures.js) | 38.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-just-pictures.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-just-pictures.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/just-pictures/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Just Pictures to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-just-pictures]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-just-pictures-fg` | `var(--kz-color-ink, #0a0a0a)` | the focus ring |
| `--kz-just-pictures-fill` | `var(--kz-color-accent, var(--kz-just-pictures-fg))` | the button, and the label of a picture |
| `--kz-just-pictures-on-fg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-just-pictures-on-fill` | `var(--kz-color-on-accent, var(--kz-just-pictures-on-fg))` | their words |
| `--kz-just-pictures-gap` | `16px` | between two pictures of the wall |
| `--kz-just-pictures-top` | `24px` | above the wall: add the height of a sticky header |
| `--kz-just-pictures-bottom` | `24px` | under the button |
| `--kz-just-pictures-radius` | `calc(12px * var(--kz-radius-scale, 1))` | corners of the pictures |

- Attributes: `data-kodza-just-pictures`, `data-line`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-just-pictures {
    --kz-just-pictures-fg: #f5f5f3;
    --kz-just-pictures-on-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Gathers the pictures, or brings the text back |
| On a picture of the wall | `Enter` / `Space` | Brings the text back, on the passage about it |
| While the wall is open | `Escape` | Brings the text back |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
