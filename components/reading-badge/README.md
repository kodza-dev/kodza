# Reading Badge

[![Reading Badge, live on kodza.dev](https://kodza.dev/anim/reading-badge/og.jpg)](https://kodza.dev/components/reading-badge/)

A pill in the bottom corner that appears once the article title has scrolled away: a ring fills as you read, the percentage rolls digit by digit beside the title, and a click goes back up to it.

**[Live demo](https://kodza.dev/components/reading-badge/)** · Blog & news · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-reading-badge.html`](kodza-reading-badge.html) | 0.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-reading-badge.css`](kodza-reading-badge.css) | 13.5 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-reading-badge.js`](kodza-reading-badge.js) | 13.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-reading-badge.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-reading-badge.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/reading-badge/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Reading Badge to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-reading-badge]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-reading-badge-bg` | `var(--kz-color-accent, var(--kz-color-ink, #0a0a0a))` |  |
| `--kz-reading-badge-fg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-reading-badge-muted` | `color-mix(in srgb, var(--kz-reading-badge-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-reading-badge-track` | `color-mix(in srgb, var(--kz-reading-badge-fg) 24%, transparent)` |  |
| `--kz-reading-badge-shadow` | `drop-shadow(0 10px 16px rgba(10, 10, 10, 0.22))` |  |
| `--kz-reading-badge-size` | `44px` | the pill's height, and the ring's box |
| `--kz-reading-badge-gutter` | `clamp(16px, 2.4vw, 28px)` | from the edges of the screen |
| `--kz-reading-badge-title-width` | `260px` | a longer title ends in an ellipsis |
| `--kz-reading-badge-layer` | `40` |  |
| `--kz-reading-badge-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | the rise |
| `--kz-reading-badge-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | the unroll |
| `--kz-reading-badge-leave` | `cubic-bezier(0.65, 0, 0.35, 1)` | folding back and dropping away |

- Attributes: `data-kodza-reading-badge`, `data-side` (e.g. `left`), `data-target`, `data-title`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-reading-badge {
    --kz-reading-badge-bg: #f2f2f0;
    --kz-reading-badge-fg: #0a0a0a;
    --kz-reading-badge-shadow: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.5));
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the badge | `Enter` / `Space` | Goes back up to the title and puts the focus on it |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
