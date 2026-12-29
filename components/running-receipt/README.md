# Running Receipt

[![Running Receipt, live on kodza.dev](https://kodza.dev/anim/running-receipt/og.jpg)](https://kodza.dev/components/running-receipt/)

A receipt closed on its total. Opened, the total runs down, uncovers the lines one by one and does the sum again as it goes, the discount included.

**[Live demo](https://kodza.dev/components/running-receipt/)** · E-commerce · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-running-receipt.html`](kodza-running-receipt.html) | 2.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-running-receipt.css`](kodza-running-receipt.css) | 19.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-running-receipt.js`](kodza-running-receipt.js) | 10.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-running-receipt.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-running-receipt.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/running-receipt/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Running Receipt to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-running-receipt]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-receipt-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-receipt-paper` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-receipt-foot` | `var(--kz-color-ink, #0a0a0a)` | the strip with the total |
| `--kz-receipt-foot-fg` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-receipt-button` | `var(--kz-color-accent, var(--kz-receipt-fg))` |  |
| `--kz-receipt-button-fg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-receipt-width` | `min(1000px, var(--kz-page-width, 1440px))` |  |
| `--kz-receipt-paper-width` | `440px` |  |
| `--kz-receipt-gap` | `72px` |  |
| `--kz-receipt-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-receipt-roll` | `0.24s` | the digits of the sum |
| `--kz-receipt-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-amount` (e.g. `64.00`, `36.00`, `12.00`, `14.00`, `-12.60`, `6.00`), `data-kodza-running-receipt`, `data-locale`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-running-receipt {
    --kz-receipt-fg: #f2f2f0;
    --kz-receipt-paper: #1c1c1c;
    --kz-receipt-foot: #f2f2f0;
    --kz-receipt-foot-fg: #0a0a0a;
    --kz-receipt-button-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Adds the lines up, or folds them back, even halfway through |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
