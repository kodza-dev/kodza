# True Size

[![True Size, live on kodza.dev](https://kodza.dev/anim/true-size/og.jpg)](https://kodza.dev/components/true-size/)

Equal product cards, then one button puts them all at true scale on one ground line, next to a person. You bring a cut-out photo of each product, cropped to its edges, and its real height. Click again to go back.

**[Live demo](https://kodza.dev/components/true-size/)** · E-commerce · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-true-size.html`](kodza-true-size.html) | 2.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-true-size.css`](kodza-true-size.css) | 18.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-true-size.js`](kodza-true-size.js) | 17.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-true-size.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-true-size.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/true-size/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza True Size to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-true-size` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-true-size-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-true-size-fill` | `var(--kz-color-accent, var(--kz-true-size-fg))` | the button |
| `--kz-true-size-on-fill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` | its text |
| `--kz-true-size-surface` | `color-mix(in srgb, var(--kz-true-size-fg) 6%, var(--kz-color-page, #f2f2f0))` | behind the photos |
| `--kz-true-size-surface-hover` | `color-mix(in srgb, var(--kz-true-size-fg) 13%, var(--kz-color-page, #f2f2f0))` |  |
| `--kz-true-size-muted` | `color-mix(in srgb, var(--kz-true-size-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-true-size-rule` | `color-mix(in srgb, var(--kz-true-size-fg) 24%, var(--kz-true-size-surface))` | the ground line |
| `--kz-true-size-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-true-size-columns` | `4` | as many as there are products; 2 on a phone |
| `--kz-true-size-stage` | `480px` | height of a photo card |
| `--kz-true-size-stage-small` | `236px` | the same on a phone |
| `--kz-true-size-floor` | `40px` | from the ground line to the foot of the card |
| `--kz-true-size-gap` | `16px` |  |
| `--kz-true-size-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-true-size-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-height` (e.g. `46`, `186`, `19`, `132`, `170`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-true-size {
    --kz-true-size-fg: #f5f5f3;
    --kz-true-size-on-fill: #0a0a0a;
    --kz-true-size-surface: #191919;
    --kz-true-size-surface-hover: #262626;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
