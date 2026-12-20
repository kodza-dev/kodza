# CTA Dock

[![CTA Dock, live on kodza.dev](https://kodza.dev/anim/cta-dock/og.jpg)](https://kodza.dev/components/cta-dock/)

One button for the whole page: it leaves the hero, follows the reading at the bottom of the screen, takes each section's word and lands in the last section, in its colours.

**[Live demo](https://kodza.dev/components/cta-dock/)** · CTA & Newsletter · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-cta-dock.html`](kodza-cta-dock.html) | 0.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-cta-dock.css`](kodza-cta-dock.css) | 6.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-cta-dock.js`](kodza-cta-dock.js) | 17.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-cta-dock.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-cta-dock.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/cta-dock/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza CTA Dock to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-cta-dock]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-cta-dock-bg` | `var(--kz-color-accent, var(--kz-color-ink, #0a0a0a))` |  |
| `--kz-cta-dock-fg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-cta-dock-invert-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-cta-dock-invert-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-cta-dock-height` | `52px` |  |
| `--kz-cta-dock-padding` | `24px` |  |
| `--kz-cta-dock-offset` | `24px` |  |
| `--kz-cta-dock-layer` | `40` | z-index while it follows: above the page, under a modal |
| `--kz-cta-dock-shadow` | `0 16px 36px -14px rgba(0, 0, 0, 0.42), 0 2px 6px rgba(0, 0, 0, 0.08)` |  |

- Attributes: `data-cta-href`, `data-cta-say`, `data-kodza-cta-dock`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-cta-dock {
    --kz-cta-dock-bg: #f2f2f0;
    --kz-cta-dock-fg: #0a0a0a;
    --kz-cta-dock-invert-bg: #0a0a0a;
    --kz-cta-dock-invert-fg: #f2f2f0;
    --kz-cta-dock-shadow: 0 16px 36px -14px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(10, 10, 10, 0.08);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

Every colour is a variable: --kz-cta-dock-bg, -fg, -invert-bg and -invert-fg. The demo's dark part has the recipe.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
