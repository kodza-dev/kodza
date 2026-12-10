# Promo Code Field

[![Promo Code Field, live on kodza.dev](https://kodza.dev/anim/promo-code-field/og.jpg)](https://kodza.dev/components/promo-code-field/)

The order summary of a checkout with its promo code field: the field unfolds, Apply says it is checking, a good code becomes a removable chip and the totals roll to the new price, a wrong one says why under the field.

**[Live demo](https://kodza.dev/components/promo-code-field/)** · E-commerce · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-promo-code-field.html`](kodza-promo-code-field.html) | 3.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-promo-code-field.css`](kodza-promo-code-field.css) | 35.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-promo-code-field.js`](kodza-promo-code-field.js) | 14.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-promo-code-field.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-promo-code-field.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/promo-code-field/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Promo Code Field to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-promo-code` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-promo-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-promo-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-promo-muted` | `color-mix(in srgb, var(--kz-promo-fg) 62%, transparent)` |  |
| `--kz-promo-text` | `color-mix(in srgb, var(--kz-promo-fg) 76%, transparent)` | the summary rows |
| `--kz-promo-line` | `color-mix(in srgb, var(--kz-promo-fg) 12%, transparent)` |  |
| `--kz-promo-field-line` | `color-mix(in srgb, var(--kz-promo-fg) 14%, transparent)` |  |
| `--kz-promo-field-hover` | `color-mix(in srgb, var(--kz-promo-fg) 30%, transparent)` |  |
| `--kz-promo-soft` | `color-mix(in srgb, var(--kz-promo-fg) 6%, transparent)` |  |
| `--kz-promo-button` | `var(--kz-color-accent, var(--kz-promo-fg))` |  |
| `--kz-promo-on-button` | `var(--kz-color-on-accent, var(--kz-promo-bg))` |  |
| `--kz-promo-error` | `var(--kz-color-error, var(--kz-promo-fg))` |  |
| `--kz-promo-width` | `440px` |  |
| `--kz-promo-pad` | `clamp(20px, 3vw, 28px)` |  |
| `--kz-promo-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-promo-field-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-promo-fold` | `0.6s` | a row folding in or out |
| `--kz-promo-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-promo-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-promo-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

- Attributes: `data-codes` (e.g. `{"WINTER10":{"percent":10,"label":"−10%"},"FREESHIP":{"shipping":0,"label":"Free shipping"}}`), `data-currency` (e.g. `EUR`), `data-promo` (e.g. `shipping`, `discount`, `total`), `data-shipping` (e.g. `6`), `data-subtotal` (e.g. `124`)
- Events: `kodza:promo-apply`, `kodza:promo-remove`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-promo-code {
    --kz-promo-bg: #161616;
    --kz-promo-fg: #f2f2f0;
    --kz-promo-line: rgba(255, 255, 255, 0.12);
    --kz-promo-field-line: rgba(255, 255, 255, 0.16);
    --kz-promo-field-hover: rgba(255, 255, 255, 0.34);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On Have a promo code? | `Enter` / `Space` | Opens or closes the field, and puts the focus in it |
| In the field | `Enter` | Checks it: a good code becomes a chip, a bad one says why |
| On the chip | `Enter` / `Space` | Removes the code and puts the totals back |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
