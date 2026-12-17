# Footer App

[![Footer App, live on kodza.dev](https://kodza.dev/anim/footer-app/og.jpg)](https://kodza.dev/components/footer-app/)

A footer for a mobile app: the App Store and Google Play badges above the site's columns. Hovered or focused, a badge opens its QR code; on a phone, the visitor's own store comes first.

**[Live demo](https://kodza.dev/components/footer-app/)** · Footer · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-footer-app.html`](kodza-footer-app.html) | 5.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-footer-app.css`](kodza-footer-app.css) | 34.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-footer-app.js`](kodza-footer-app.js) | 28.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-footer-app.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-footer-app.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/footer-app/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Footer App to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-footer-app]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-footer-app-bg` | `var(--kz-color-page, #ffffff)` |  |
| `--kz-footer-app-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-footer-app-muted` | `color-mix(in srgb, var(--kz-footer-app-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-footer-app-line` | `color-mix(in srgb, var(--kz-footer-app-fg) 22%, transparent)` | the hairlines |
| `--kz-footer-app-width` | `calc(var(--kz-page-width, 1440px) + 2 * var(--kz-footer-app-pad))` | the content, centred |
| `--kz-footer-app-pad` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-footer-app-gap` | `clamp(14px, 1vw, 20px)` | between the twelve columns |
| `--kz-footer-app-air` | `clamp(56px, 5.6vw, 120px)` | under a row |
| `--kz-footer-app-rule-gap` | `clamp(14px, 1.5vw, 28px)` | from a hairline to its text |
| `--kz-footer-app-icon` | `clamp(56px, 5.6vw, 104px)` | the app icon's side |
| `--kz-footer-app-badge` | `var(--kz-color-accent, var(--kz-footer-app-fg))` | a store badge |
| `--kz-footer-app-badge-fg` | `var(--kz-color-on-accent, var(--kz-footer-app-bg))` |  |
| `--kz-footer-app-badge-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-footer-app-card` | `var(--kz-color-paper, #ffffff)` | the card that holds the QR code |
| `--kz-footer-app-rim` | `6px` | how far the card reaches past its badge |
| `--kz-footer-app-qr-ink` | `#0a0a0a` | dark on light whatever the theme: phones read it best |
| `--kz-footer-app-qr-paper` | `#ffffff` |  |
| `--kz-footer-app-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-footer-app-fold` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-kodza-footer-app`, `data-qr`, `data-store` (e.g. `ios`, `android`), `data-system`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-footer-app {
    --kz-footer-app-bg: #141414;
    --kz-footer-app-fg: #f2f2f0;
    --kz-footer-app-card: #1c1c1c;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

Every colour is a variable on the footer: set --kz-footer-app-bg, -fg and -card (the demo's dark band has the recipe). The badges take -fg, their text -bg; the QR code stays dark on white, --kz-footer-app-qr-ink and -qr-paper, because phones read it best.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a store badge, or anywhere while its code is shown | `Escape` | Hides its QR code |
| On a section's button, on a phone | `Enter` | Unfolds its pages, or folds them back |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
