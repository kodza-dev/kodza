# Footer Donate

[![Footer Donate, live on kodza.dev](https://kodza.dev/anim/footer-donate/og.jpg)](https://kodza.dev/components/footer-donate/)

A charity's footer where the gift comes first: once or monthly, an amount or your own, and what it really costs after tax relief, rolled as you choose. The button goes to the payment page.

**[Live demo](https://kodza.dev/components/footer-donate/)** · Footer · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-footer-donate.html`](kodza-footer-donate.html) | 6.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-footer-donate.css`](kodza-footer-donate.css) | 42.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-footer-donate.js`](kodza-footer-donate.js) | 28.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-footer-donate.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-footer-donate.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/footer-donate/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Footer Donate to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-footer-donate]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-footer-donate-bg` | `var(--kz-color-page, #ffffff)` |  |
| `--kz-footer-donate-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-footer-donate-muted` | `color-mix(in srgb, var(--kz-footer-donate-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-footer-donate-line` | `color-mix(in srgb, var(--kz-footer-donate-fg) 22%, transparent)` | the hairlines |
| `--kz-footer-donate-edge` | `color-mix(in srgb, var(--kz-footer-donate-fg) 12%, transparent)` | around the pills |
| `--kz-footer-donate-card` | `var(--kz-color-paper, #ffffff)` | inside the pills and the amount field |
| `--kz-footer-donate-ink` | `var(--kz-color-accent, var(--kz-footer-donate-fg))` | the sliding pill and the button |
| `--kz-footer-donate-on-ink` | `var(--kz-color-on-accent, var(--kz-footer-donate-bg))` |  |
| `--kz-footer-donate-width` | `calc(var(--kz-page-width, 1440px) + 2 * var(--kz-footer-donate-pad))` | the content, centred |
| `--kz-footer-donate-pad` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-footer-donate-gap` | `clamp(14px, 1vw, 20px)` | between the twelve columns |
| `--kz-footer-donate-air` | `clamp(56px, 5.6vw, 120px)` | under a row |
| `--kz-footer-donate-rule-gap` | `clamp(14px, 1.5vw, 28px)` | from a hairline to its text |
| `--kz-footer-donate-pill` | `44px` | once / monthly, the amounts, the free amount |
| `--kz-footer-donate-button` | `52px` |  |
| `--kz-footer-donate-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-currency` (e.g. `EUR`), `data-kodza-footer-donate`, `data-locale`, `data-rate` (e.g. `66`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-footer-donate {
    --kz-footer-donate-bg: #141414;
    --kz-footer-donate-fg: #f2f2f0;
    --kz-footer-donate-card: #1c1c1c;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

Every colour is a variable on the footer: set --kz-footer-donate-bg, -fg and -card (the demo's dark band has the recipe). The sliding pill and the button take -fg, their text -bg; --kz-color-accent recolours them both.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a frequency or an amount | `ArrowRight` / `ArrowDown` | Moves the pill to the next choice |
|  | `ArrowLeft` / `ArrowUp` | Moves the pill to the previous choice |
| In the free amount's field | `Enter` | Sends the gift to the payment page |
| On a section's button, on a phone | `Enter` | Unfolds its pages, or folds them back |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
