# Deck Deal

[![Deck Deal, live on kodza.dev](https://kodza.dev/anim/deck-deal/og.jpg)](https://kodza.dev/components/deck-deal/)

A portfolio grid that waits as a fanned deck of pictures. Deal sends the cards to their places one by one on a small arc, each caption rising as its card lands. Gather plays it back.

**[Live demo](https://kodza.dev/components/deck-deal/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-deck-deal.html`](kodza-deck-deal.html) | 4.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-deck-deal.css`](kodza-deck-deal.css) | 16.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-deck-deal.js`](kodza-deck-deal.js) | 17.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-deck-deal.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-deck-deal.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/deck-deal/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Deck Deal to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-deck-deal]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-deck-deal-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-deck-deal-dim` | `color-mix(in srgb, var(--kz-deck-deal-ink) 62%, transparent)` |  |
| `--kz-deck-deal-line` | `color-mix(in srgb, var(--kz-deck-deal-ink) 14%, transparent)` |  |
| `--kz-deck-deal-edge` | `color-mix(in srgb, var(--kz-deck-deal-ink) 8%, transparent)` | the hairline around a lifted card |
| `--kz-deck-deal-placeholder` | `color-mix(in srgb, var(--kz-deck-deal-ink) 8%, transparent)` | behind a picture while it loads |
| `--kz-deck-deal-fill` | `var(--kz-color-accent, var(--kz-deck-deal-ink))` | the Deal button under the pointer |
| `--kz-deck-deal-on-fill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-deck-deal-shadow` | `0 24px 50px rgba(10, 10, 10, 0.28)` | under a card in the deck or in the air |
| `--kz-deck-deal-height` | `clamp(720px, 72cqi, 820px)` | the table, deck and grid, while the script runs (a narrow table follows its width) |
| `--kz-deck-deal-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-deck-deal-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Attributes: `data-kodza-deck-deal`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-deck-deal {
    --kz-deck-deal-ink: #f2f2f0;
    --kz-deck-deal-on-fill: #0a0a0a;
    --kz-deck-deal-shadow: 0 24px 50px rgba(0, 0, 0, 0.55);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On Deal | `Enter` / `Space` | Deals the cards onto the grid, or gathers them back |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
