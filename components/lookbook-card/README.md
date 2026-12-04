# Lookbook Card

[![Lookbook Card, live on kodza.dev](https://kodza.dev/anim/lookbook-card/og.jpg)](https://kodza.dev/components/lookbook-card/)

A photo card with its spec sheet behind: on hover, focus or tap the photo pulls up along a straight edge, with a little parallax, and the lines rise from their masks.

**[Live demo](https://kodza.dev/components/lookbook-card/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-lookbook-card.html`](kodza-lookbook-card.html) | 2.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-lookbook-card.css`](kodza-lookbook-card.css) | 21.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-lookbook-card.js`](kodza-lookbook-card.js) | 7.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-lookbook-card.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-lookbook-card.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/lookbook-card/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Lookbook Card to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-lookbook-card]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-lookbook-card-bg` | `var(--kz-color-ink, #0a0a0a)` | the sheet's ground |
| `--kz-lookbook-card-fg` | `var(--kz-color-paper, #ffffff)` | its text |
| `--kz-lookbook-card-muted` | `color-mix(in srgb, var(--kz-lookbook-card-fg) 70%, transparent)` |  |
| `--kz-lookbook-card-rule` | `color-mix(in srgb, var(--kz-lookbook-card-fg) 18%, transparent)` |  |
| `--kz-lookbook-card-border` | `transparent` |  |
| `--kz-lookbook-card-ring` | `var(--kz-color-ink, #0a0a0a)` | the keyboard focus ring |
| `--kz-lookbook-card-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-lookbook-card-pad` | `24px` |  |
| `--kz-lookbook-card-ratio` | `4 / 5` |  |
| `--kz-lookbook-card-sheet` | `30%` | the least the photo gives up: it pulls up as far as the text needs |
| `--kz-lookbook-card-sheet-wide` | `50%` | the same, on a --wide card |
| `--kz-lookbook-card-drift` | `14%` | how far the photo rises as it pulls up |
| `--kz-lookbook-card-open` | `calc(0.85s * var(--kz-motion-scale, 1))` | the photo pulling up |
| `--kz-lookbook-card-close` | `calc(0.6s * var(--kz-motion-scale, 1))` | and coming back |
| `--kz-lookbook-card-after` | `calc(0.2s * var(--kz-motion-scale, 1))` | the first line waits for the edge |
| `--kz-lookbook-card-stagger` | `calc(0.11s * var(--kz-motion-scale, 1))` | then one line every |
| `--kz-lookbook-card-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-lookbook-card-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-lookbook-card-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

- Modifiers: `.kodza-lookbook-card--wide`
- Attributes: `data-kodza-lookbook-card`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-lookbook-card {
    --kz-lookbook-card-bg: #161616;
    --kz-lookbook-card-fg: #f2f2f0;
    --kz-lookbook-card-border: rgba(255, 255, 255, 0.12);
    --kz-lookbook-card-ring: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On an open card | `Escape` | Puts the photo back, until focus or the mouse returns |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
