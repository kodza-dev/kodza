# Scroll Bend

[![Scroll Bend, live on kodza.dev](https://kodza.dev/anim/scroll-bend/og.jpg)](https://kodza.dev/components/scroll-bend/)

A picture that bends with the speed of the scroll, like a sheet of paper: its middle rises, its corners hold, and at rest it lies flat. Native WebGL, drawn from the real img.

**[Live demo](https://kodza.dev/components/scroll-bend/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-scroll-bend.html`](kodza-scroll-bend.html) | 0.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-scroll-bend.css`](kodza-scroll-bend.css) | 6.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-scroll-bend.js`](kodza-scroll-bend.js) | 21.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-scroll-bend.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-scroll-bend.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/scroll-bend/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Scroll Bend to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-scroll-bend]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-scroll-bend-strength` | `1` |  |
| `--kz-scroll-bend-shade` | `0.12` |  |
| `--kz-scroll-bend-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-scroll-bend-edge` | `color-mix(in srgb, var(--kz-color-ink, #0a0a0a) 8%, transparent)` |  |
| `--kz-scroll-bend-placeholder` | `color-mix(in srgb, var(--kz-color-ink, #0a0a0a) 6%, transparent)` |  |
| `--kz-scroll-bend-caption` | `color-mix(in srgb, var(--kz-color-ink, #0a0a0a) 62%, transparent)` |  |
| `--kz-scroll-bend-caption-gap` | `12px` |  |

- Attributes: `data-kodza-scroll-bend`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-scroll-bend {
    --kz-scroll-bend-caption: rgba(242, 242, 240, 0.62);
    --kz-scroll-bend-edge: rgba(255, 255, 255, 0.12);
    --kz-scroll-bend-placeholder: rgba(255, 255, 255, 0.06);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
