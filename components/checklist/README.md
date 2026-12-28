# Checklist

[![Checklist, live on kodza.dev](https://kodza.dev/anim/checklist/og.jpg)](https://kodza.dev/components/checklist/)

A list to tick off. A ticked line is struck out and slides down with the ones done, the title counts what is left, and the page remembers it for the next visit.

**[Live demo](https://kodza.dev/components/checklist/)** · Content sections · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-checklist.html`](kodza-checklist.html) | 2.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-checklist.css`](kodza-checklist.css) | 20.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-checklist.js`](kodza-checklist.js) | 16.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-checklist.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-checklist.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/checklist/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Checklist to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-checklist]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-checklist-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-checklist-muted` | `color-mix(in srgb, var(--kz-checklist-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-checklist-bg` | `var(--kz-color-page, #f2f2f0)` | solid: a line passes over the others on its way down |
| `--kz-checklist-line` | `color-mix(in srgb, var(--kz-checklist-fg) 14%, var(--kz-checklist-bg))` |  |
| `--kz-checklist-accent` | `var(--kz-color-accent, var(--kz-checklist-fg))` | a ticked box, the button |
| `--kz-checklist-on-accent` | `var(--kz-color-on-accent, var(--kz-checklist-bg))` |  |
| `--kz-checklist-width` | `min(1160px, var(--kz-page-width, 1440px))` |  |
| `--kz-checklist-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | 0px inside a column that has its own margins |
| `--kz-checklist-space` | `88px` | above and below |
| `--kz-checklist-row` | `64px` |  |
| `--kz-checklist-size` | `19px` | the text of a line |
| `--kz-checklist-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-kodza-checklist`, `data-save`, `data-text-done` (e.g. `In the folder`)
- Events: `kodza:check`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-checklist {
    --kz-checklist-fg: #f2f2f0;
    --kz-checklist-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a line already done | `Space` | Unticks it: it goes back up the list |
| On a line | `Space` | Ticks it and moves on to the next one left |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
