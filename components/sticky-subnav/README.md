# Sticky Subnav

[![Sticky Subnav, live on kodza.dev](https://kodza.dev/anim/sticky-subnav/og.jpg)](https://kodza.dev/components/sticky-subnav/)

A product page's second bar: it slides in once the title is behind you, an ink pill follows the section you read, and the buy button opens when the page's own one scrolls away.

**[Live demo](https://kodza.dev/components/sticky-subnav/)** · Navigation · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-sticky-subnav.html`](kodza-sticky-subnav.html) | 0.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-sticky-subnav.css`](kodza-sticky-subnav.css) | 13.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-sticky-subnav.js`](kodza-sticky-subnav.js) | 13.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-sticky-subnav.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-sticky-subnav.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/sticky-subnav/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Sticky Subnav to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-sticky-subnav]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-sticky-subnav-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-sticky-subnav-bg` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-sticky-subnav-glass` | `color-mix(in srgb, var(--kz-sticky-subnav-bg) 84%, transparent)` |  |
| `--kz-sticky-subnav-line` | `color-mix(in srgb, var(--kz-sticky-subnav-fg) 10%, transparent)` |  |
| `--kz-sticky-subnav-soft` | `color-mix(in srgb, var(--kz-sticky-subnav-fg) 6%, transparent)` |  |
| `--kz-sticky-subnav-ink` | `var(--kz-color-accent, var(--kz-sticky-subnav-fg))` |  |
| `--kz-sticky-subnav-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-sticky-subnav-top` | `0px` | where it sticks: the height of a site header above it |
| `--kz-sticky-subnav-height` | `60px` |  |
| `--kz-sticky-subnav-blur` | `14px` |  |
| `--kz-sticky-subnav-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-sticky-subnav-width` | `calc(var(--kz-page-width, 1440px) + 2 * var(--kz-sticky-subnav-gutter))` |  |
| `--kz-sticky-subnav-duration` | `0.55s` |  |
| `--kz-sticky-subnav-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |

- Attributes: `data-buy-after`, `data-kodza-sticky-subnav`, `data-show-after`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-sticky-subnav {
    --kz-sticky-subnav-fg: #f2f2f0;
    --kz-sticky-subnav-bg: #0a0a0a;
    --kz-sticky-subnav-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

It takes the page's colours from --kz-color-ink and --kz-color-page. On a dark page on its own, set --kz-sticky-subnav-fg, --kz-sticky-subnav-bg and --kz-sticky-subnav-on-ink on it (the demo's dark band shows the three).

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a section link | `Enter` | Scrolls to the section, focus on its heading |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
