# Slit Word

[![Slit Word, live on kodza.dev](https://kodza.dev/anim/slit-word/og.jpg)](https://kodza.dev/components/slit-word/)

One giant word cut into horizontal strips pushed apart to the left and right, that lock into place from the top down while the section is pinned and scrolled; scroll back up and they come apart again.

**[Live demo](https://kodza.dev/components/slit-word/)** · Text effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-slit-word.html`](kodza-slit-word.html) | 0.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-slit-word.css`](kodza-slit-word.css) | 7.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-slit-word.js`](kodza-slit-word.js) | 11.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-slit-word.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-slit-word.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/slit-word/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Slit Word to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-slit-word` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-slit-word-bg` | `var(--kz-color-page, #f2f2f0)` | the background |
| `--kz-slit-word-fg` | `var(--kz-color-ink, #0a0a0a)` | the word and the text |
| `--kz-slit-word-muted` | `var(--kz-text-muted, 62%)` | the share of the text colour the small text keeps |
| `--kz-slit-word-length` | `260svh` | how long the section stays pinned, its own screen included |
| `--kz-slit-word-width` | `var(--kz-page-width, 1440px)` | the widest the word and the text get |
| `--kz-slit-word-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-slit-word {
    --kz-slit-word-bg: #0a0a0a;
    --kz-slit-word-fg: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
