# Stretch Letters

[![Stretch Letters, live on kodza.dev](https://kodza.dev/anim/stretch-letters/og.jpg)](https://kodza.dev/components/stretch-letters/)

The brand name at the end of the page, set across the width, that stretches as you scroll: the tops go up, the feet go down, and only the stems are left, top to bottom of the screen.

**[Live demo](https://kodza.dev/components/stretch-letters/)** · Text effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-stretch-letters.html`](kodza-stretch-letters.html) | 0.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-stretch-letters.css`](kodza-stretch-letters.css) | 7.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-stretch-letters.js`](kodza-stretch-letters.js) | 11.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-stretch-letters.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-stretch-letters.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/stretch-letters/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Stretch Letters to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-stretch-letters` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-stretch-letters-bg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-stretch-letters-fg` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-stretch-letters-run` | `180vh` | how long you scroll while the name stretches, on top of one screen |
| `--kz-stretch-letters-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |
| `--kz-stretch-letters-weight` | `var(--kz-font-display-weight, 600)` |  |
| `--kz-stretch-letters-tracking` | `var(--kz-font-display-tracking, -0.045em)` |  |
| `--kz-stretch-letters-label` | `var(--kz-font-label, var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace))` | the bar above the name |

- Attributes: `data-cut`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-stretch-letters {
    --kz-stretch-letters-bg: #f2f2f0;
    --kz-stretch-letters-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

Every colour is a variable on the root: set --kz-stretch-letters-bg and --kz-stretch-letters-fg for a paper ending on a dark site (the demo's dark band has the recipe). The bar above the name is white in difference, so it reads on both.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
