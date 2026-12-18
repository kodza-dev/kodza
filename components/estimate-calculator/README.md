# Estimate Calculator

[![Estimate Calculator, live on kodza.dev](https://kodza.dev/anim/estimate-calculator/og.jpg)](https://kodza.dev/components/estimate-calculator/)

A quote card with a native range, a row of radios and checkboxes: the total and its likely range roll digit by digit. The formula lives in data- attributes: amounts, factors or a loan's monthly payment.

**[Live demo](https://kodza.dev/components/estimate-calculator/)** · Cards · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-estimate-calculator.html`](kodza-estimate-calculator.html) | 4.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-estimate-calculator.css`](kodza-estimate-calculator.css) | 34.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-estimate-calculator.js`](kodza-estimate-calculator.js) | 28.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-estimate-calculator.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-estimate-calculator.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/estimate-calculator/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Estimate Calculator to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-estimate-calculator]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-estimate-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-estimate-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-estimate-muted` | `color-mix(in srgb, var(--kz-estimate-fg) 62%, transparent)` |  |
| `--kz-estimate-border` | `color-mix(in srgb, var(--kz-estimate-fg) 10%, transparent)` |  |
| `--kz-estimate-border-hover` | `color-mix(in srgb, var(--kz-estimate-fg) 28%, transparent)` |  |
| `--kz-estimate-rail` | `color-mix(in srgb, var(--kz-estimate-fg) 18%, transparent)` |  |
| `--kz-estimate-ink` | `var(--kz-color-accent, var(--kz-estimate-fg))` |  |
| `--kz-estimate-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-estimate-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-estimate-width` | `400px` |  |
| `--kz-estimate-pad` | `28px` |  |
| `--kz-estimate-thumb` | `20px` |  |
| `--kz-estimate-track` | `4px` |  |
| `--kz-estimate-switch` | `44px` |  |
| `--kz-estimate-gap` | `4px` |  |
| `--kz-estimate-duration` | `0.55s` |  |
| `--kz-estimate-chip` | `40px` |  |

- Attributes: `data-add` (e.g. `1200`, `900`, `1500`), `data-add-each` (e.g. `350`), `data-base` (e.g. `1800`), `data-currency` (e.g. `EUR`), `data-format`, `data-kodza-estimate-calculator`, `data-locale` (e.g. `en-IE`), `data-model`, `data-param` (e.g. `budget`), `data-round` (e.g. `100`), `data-spread` (e.g. `-10% +25%`), `data-times` (e.g. `0.8`, `1`, `1.4`), `data-unit` (e.g. `page|pages`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-estimate-calculator {
    --kz-estimate-bg: #161616;
    --kz-estimate-fg: #f2f2f0;
    --kz-estimate-muted: rgba(242, 242, 240, 0.62);
    --kz-estimate-border: rgba(255, 255, 255, 0.12);
    --kz-estimate-border-hover: rgba(255, 255, 255, 0.28);
    --kz-estimate-rail: rgba(255, 255, 255, 0.18);
    --kz-estimate-ink: #f2f2f0;
    --kz-estimate-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a slider | `ArrowRight` / `ArrowUp` | Adds one step |
|  | `ArrowLeft` / `ArrowDown` | Takes one step off |
|  | `Home` / `End` | Jumps to the lowest or the highest value |
|  | `PageUp` / `PageDown` | A tenth of the range up or down |
| On an option | `ArrowRight` / `ArrowDown` | Picks the next option, round and round |
|  | `ArrowLeft` / `ArrowUp` | Picks the previous option, round and round |
| On an extra | `Space` | Adds or removes the extra |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
