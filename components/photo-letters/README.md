# Photo Letters

[![Photo Letters, live on kodza.dev](https://kodza.dev/anim/photo-letters/og.jpg)](https://kodza.dev/components/photo-letters/)

A name across the width, one project per letter: point at, tab to or tap a letter and the project's photo takes its place, cut to its size.

**[Live demo](https://kodza.dev/components/photo-letters/)** · Image effects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-photo-letters.html`](kodza-photo-letters.html) | 2.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-photo-letters.css`](kodza-photo-letters.css) | 8.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-photo-letters.js`](kodza-photo-letters.js) | 13.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-photo-letters.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-photo-letters.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/photo-letters/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Photo Letters to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-photo-letters` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-photo-letters-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-photo-letters-muted` | `color-mix(in srgb, var(--kz-photo-letters-fg) var(--kz-text-muted, 62%), transparent)` | the hint |
| `--kz-photo-letters-weight` | `var(--kz-font-display-weight, 600)` |  |
| `--kz-photo-letters-gap` | `0.03em` | the space kept on each side of a photo, in the letters' size |
| `--kz-photo-letters-label` | `var(--kz-font-label, var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace))` | caption and hint |

- Attributes: `data-caption` (e.g. `01 · Colonnade, Le Havre`, `02 · Archway, Étretat`, `03 · Stairs, Fécamp`, `04 · Block, Honfleur`, `05 · Float, Rouen`), `data-out`, `data-state`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-photo-letters {
    --kz-photo-letters-fg: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a letter | `Tab` / `Shift+Tab` | Next or previous letter, its photo follows the focus |
|  | `Enter` | Opens the project |
| On a letter, while its photo shows | `Escape` | Hides the photo, focus stays on the letter |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
