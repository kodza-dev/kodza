# Seat Pricing

[![Seat Pricing, live on kodza.dev](https://kodza.dev/anim/seat-pricing/og.jpg)](https://kodza.dev/components/seat-pricing/)

A price that follows the seat count on a real range input: the total, the price per seat and the yearly saving roll digit by digit, the plan changes name past each threshold, and billing slides like a pill.

**[Live demo](https://kodza.dev/components/seat-pricing/)** · Cards · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-seat-pricing.html`](kodza-seat-pricing.html) | 2.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-seat-pricing.css`](kodza-seat-pricing.css) | 39.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-seat-pricing.js`](kodza-seat-pricing.js) | 25.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-seat-pricing.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-seat-pricing.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/seat-pricing/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Seat Pricing to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-seat-pricing]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-seat-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-seat-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-seat-muted` | `color-mix(in srgb, var(--kz-seat-fg) 62%, transparent)` |  |
| `--kz-seat-border` | `color-mix(in srgb, var(--kz-seat-fg) 10%, transparent)` |  |
| `--kz-seat-rail` | `color-mix(in srgb, var(--kz-seat-fg) 18%, transparent)` |  |
| `--kz-seat-ink` | `var(--kz-color-accent, var(--kz-seat-fg))` |  |
| `--kz-seat-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-seat-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-seat-width` | `640px` |  |
| `--kz-seat-pad` | `28px` |  |
| `--kz-seat-thumb` | `20px` |  |
| `--kz-seat-track` | `4px` |  |
| `--kz-seat-duration` | `0.55s` |  |
| `--kz-seat-slide` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |

- Attributes: `data-billing-param`, `data-currency` (e.g. `USD`), `data-from` (e.g. `1`, `2`, `25`, `100`), `data-kodza-seat-pricing`, `data-locale`, `data-monthly` (e.g. `25`, `20`, `15`, `10`), `data-seats` (e.g. `1-10, 12-24 by 2, 25-100 by 5, 110-250 by 10`), `data-seats-param`, `data-yearly` (e.g. `20`, `16`, `12`, `8`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-seat-pricing {
    --kz-seat-bg: #161616;
    --kz-seat-fg: #f2f2f0;
    --kz-seat-muted: rgba(242, 242, 240, 0.62);
    --kz-seat-border: rgba(255, 255, 255, 0.12);
    --kz-seat-rail: rgba(255, 255, 255, 0.18);
    --kz-seat-ink: #f2f2f0;
    --kz-seat-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the seats slider | `ArrowRight` / `ArrowUp` | Adds one step of seats |
|  | `ArrowLeft` / `ArrowDown` | Takes one step of seats off |
|  | `Home` / `End` | Jumps to the fewest or the most seats |
|  | `PageUp` / `PageDown` | A tenth of the range up or down |
| On the billing switch | `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` | Switches between monthly and yearly |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
