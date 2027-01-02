# Short Version

[![Short Version, live on kodza.dev](https://kodza.dev/anim/short-version/og.jpg)](https://kodza.dev/components/short-version/)

An article that folds down to its key sentences. The rest is wiped away, the kept sentences close up into a short text, and the reading time follows.

**[Live demo](https://kodza.dev/components/short-version/)** · Text effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-short-version.html`](kodza-short-version.html) | 2.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-short-version.css`](kodza-short-version.css) | 14.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-short-version.js`](kodza-short-version.js) | 17.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-short-version.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-short-version.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/short-version/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Short Version to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-short-version]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-short-fg` | `var(--kz-color-ink, #0a0a0a)` | title and key sentences |
| `--kz-short-muted` | `color-mix(in srgb, var(--kz-short-fg) var(--kz-text-muted, 66%), transparent)` | the rest |
| `--kz-short-bg` | `var(--kz-color-accent, var(--kz-short-fg))` | the button |
| `--kz-short-on-bg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-short-title` | `clamp(38px, 4.9vw, 76px)` |  |
| `--kz-short-size` | `clamp(18px, 1.45vw, 21px)` | the article |
| `--kz-short-gap` | `clamp(32px, 7vw, 112px)` | between the title and the article |
| `--kz-short-height` | `52px` |  |
| `--kz-short-roll` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-kodza-short-version`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-short-version {
    --kz-short-fg: #f2f2f0;
    --kz-short-on-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Folds the article, or opens it again, even halfway through |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
