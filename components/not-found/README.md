# Not Found

[![Not Found, live on kodza.dev](https://kodza.dev/anim/not-found/og.jpg)](https://kodza.dev/components/not-found/)

A 404 page that compares the address with the site's own pages and corrects it letter by letter, swapped letters crossing in an arc, then links to the right page. A field corrects any other address the same way.

**[Live demo](https://kodza.dev/components/not-found/)** · 404 & coming soon · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-not-found.html`](kodza-not-found.html) | 1.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-not-found.css`](kodza-not-found.css) | 23.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-not-found.js`](kodza-not-found.js) | 22.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-not-found.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-not-found.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/not-found/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Not Found to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-not-found]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-not-found-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-not-found-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-not-found-text` | `color-mix(in srgb, var(--kz-not-found-fg) 74%, transparent)` |  |
| `--kz-not-found-muted` | `color-mix(in srgb, var(--kz-not-found-fg) 62%, transparent)` |  |
| `--kz-not-found-line` | `color-mix(in srgb, var(--kz-not-found-fg) 10%, transparent)` |  |
| `--kz-not-found-soft` | `color-mix(in srgb, var(--kz-not-found-fg) 6%, transparent)` |  |
| `--kz-not-found-soft-hover` | `color-mix(in srgb, var(--kz-not-found-fg) 11%, transparent)` |  |
| `--kz-not-found-accent` | `var(--kz-color-accent, var(--kz-not-found-fg))` |  |
| `--kz-not-found-on-accent` | `var(--kz-color-on-accent, var(--kz-not-found-bg))` |  |
| `--kz-not-found-width` | `min(960px, var(--kz-page-width, 1440px))` |  |
| `--kz-not-found-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-not-found-size` | `clamp(44px, 11cqi, 112px)` | the address, before the script fits a long one to the width |
| `--kz-not-found-field` | `var(--kz-field-width, 320px)` |  |
| `--kz-not-found-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-host`, `data-kodza-not-found`, `data-path`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-not-found {
    --kz-not-found-bg: #161616;
    --kz-not-found-fg: #ffffff;
    --kz-not-found-line: rgba(255, 255, 255, 0.12);
    --kz-not-found-soft: rgba(255, 255, 255, 0.08);
    --kz-not-found-soft-hover: rgba(255, 255, 255, 0.14);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the address field | `Enter` | Corrects the address now, without waiting |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
