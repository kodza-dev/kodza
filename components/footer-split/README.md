# Footer Split

[![Footer Split, live on kodza.dev](https://kodza.dev/anim/footer-split/og.jpg)](https://kodza.dev/components/footer-split/)

A footer for museums and venues: the name on the left, rows on the right with live opening hours, its network, newsletter and sitemap. Lines rise from their masks as the hairlines draw; the map folds on phones.

**[Live demo](https://kodza.dev/components/footer-split/)** · Footer · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-footer-split.html`](kodza-footer-split.html) | 8.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-footer-split.css`](kodza-footer-split.css) | 48.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-footer-split.js`](kodza-footer-split.js) | 30.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-footer-split.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-footer-split.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/footer-split/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Footer Split to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-footer-split]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-footer-split-bg` | `var(--kz-color-page, #ffffff)` |  |
| `--kz-footer-split-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-footer-split-muted` | `color-mix(in srgb, var(--kz-footer-split-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-footer-split-line` | `color-mix(in srgb, var(--kz-footer-split-fg) 22%, transparent)` | hairlines and the letter's line |
| `--kz-footer-split-width` | `calc(var(--kz-page-width, 1440px) + 2 * var(--kz-footer-split-pad))` | the content, centred |
| `--kz-footer-split-pad` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-footer-split-gap` | `clamp(14px, 1vw, 20px)` | between the twelve columns |
| `--kz-footer-split-air` | `clamp(56px, 5.6vw, 120px)` | under a row |
| `--kz-footer-split-rule-gap` | `clamp(14px, 1.5vw, 28px)` | from a hairline to its text |
| `--kz-footer-split-logo` | `clamp(160px, 15.4vw, 308px)` | the mark's width |
| `--kz-footer-split-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-day` (e.g. `tue wed thu fri sat sun`), `data-error` (e.g. `That doesn't look like an email.`), `data-kodza-footer-split`, `data-now`, `data-soon`, `data-timezone` (e.g. `Europe/Paris`)
- Events: `kodza:subscribe`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-footer-split {
    --kz-footer-split-bg: #141414;
    --kz-footer-split-fg: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

Two variables colour it all: set --kz-footer-split-bg and -fg on the footer (the demo's dark band has the recipe). -muted and -line are drawn from -fg; set them too for other shades.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the email field | `Enter` | Subscribes, or says what is wrong with the address |
| On a section's button, on a phone | `Enter` / `Space` | Unfolds its pages, or folds them back |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
