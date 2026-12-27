# In the Box

[![In the Box, live on kodza.dev](https://kodza.dev/anim/in-the-box/og.jpg)](https://kodza.dev/components/in-the-box/)

A closed product box that opens on a button. Everything inside comes out and lies flat around it, to scale, with its name. A second click packs it all back.

**[Live demo](https://kodza.dev/components/in-the-box/)** · E-commerce · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-in-the-box.html`](kodza-in-the-box.html) | 3.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-in-the-box.css`](kodza-in-the-box.css) | 19.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-in-the-box.js`](kodza-in-the-box.js) | 13.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-in-the-box.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-in-the-box.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/in-the-box/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza In the Box to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-in-the-box]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-in-the-box-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-in-the-box-fill` | `var(--kz-color-accent, var(--kz-in-the-box-fg))` | the button |
| `--kz-in-the-box-on-fill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` | its text |
| `--kz-in-the-box-box` | `var(--kz-in-the-box-fg)` | the cardboard |
| `--kz-in-the-box-on-box` | `var(--kz-color-page, #f2f2f0)` | what is printed on the lid |
| `--kz-in-the-box-foam` | `#1d1d1d` | inside the box |
| `--kz-in-the-box-cut` | `#070707` | the places cut in the foam |
| `--kz-in-the-box-on-foam` | `#b4b4b1` | the note written on it |
| `--kz-in-the-box-shadow` | `rgba(10, 10, 10, 0.2)` |  |
| `--kz-in-the-box-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-in-the-box-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-in-the-box-out` | `0.8s` | an object, from the box to the table |
| `--kz-in-the-box-in` | `0.72s` | and back |
| `--kz-in-the-box-step` | `60ms` | between two objects |
| `--kz-in-the-box-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-at` (e.g. `-2.6 9.6`, `-3.75 -8.3`, `16.4 -8.1`, `-3.75 1.45`, `16.4 0.05`, `16.4 3.75`), `data-box` (e.g. `42 30.4`), `data-kodza-in-the-box`, `data-round` (e.g. `0.9`, `1.3`, `1.4`, `0.3`, `0.15`, `4`), `data-row` (e.g. `2`), `data-side` (e.g. `left`, `right`), `data-size` (e.g. `31.7 10.8`, `2.6 10.4`, `31.7 6.5`, `3.7 3.7`, `4.3 1.9`, `12 7.6`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-in-the-box {
    --kz-in-the-box-fg: #f5f5f3;
    --kz-in-the-box-on-fill: #0a0a0a;
    --kz-in-the-box-on-box: #0a0a0a;
    --kz-in-the-box-shadow: rgba(0, 0, 0, 0.6);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
