# Ring Pass

[![Ring Pass, live on kodza.dev](https://kodza.dev/anim/ring-pass/og.jpg)](https://kodza.dev/components/ring-pass/)

A pinned chapter that rings pass through: ink and paper rings grow out of the bottom of the screen one after another, the text turning at each edge, until the last one fills it and becomes the next section.

**[Live demo](https://kodza.dev/components/ring-pass/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-ring-pass.html`](kodza-ring-pass.html) | 1.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-ring-pass.css`](kodza-ring-pass.css) | 9.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-ring-pass.js`](kodza-ring-pass.js) | 9.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-ring-pass.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-ring-pass.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/ring-pass/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Ring Pass to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-ring-pass` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-ring-pass-bg` | `var(--kz-color-page, #f2f2f0)` | the first chapter, and every other ring |
| `--kz-ring-pass-ring` | `var(--kz-color-ink, #0a0a0a)` | the ink rings, and the next section |
| `--kz-ring-pass-ink` | `var(--kz-ring-pass-ring)` | the text on the background… |
| `--kz-ring-pass-on-ring` | `var(--kz-ring-pass-bg)` | …and on an ink ring |
| `--kz-ring-pass-muted` | `var(--kz-text-muted, 62%)` | the share of the text colour the small text keeps |
| `--kz-ring-pass-length` | `320svh` | how long the chapter stays pinned, its own screen included |
| `--kz-ring-pass-pad` | `clamp(72px, 9vw, 136px)` | the room above and below the content |
| `--kz-ring-pass-width` | `var(--kz-page-width, 1440px)` | the content's widest |
| `--kz-ring-pass-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-ring-pass {
    --kz-ring-pass-bg: #0a0a0a;
    --kz-ring-pass-ring: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
