# Search Overlay

[![Search Overlay, live on kodza.dev](https://kodza.dev/anim/search-overlay/og.jpg)](https://kodza.dev/components/search-overlay/)

The site search behind a header magnifier: a curtain drops, results group as you type and rise from a mask. A real ?s= form, results from the HTML or a JSON address.

**[Live demo](https://kodza.dev/components/search-overlay/)** · Navigation · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-search-overlay.html`](kodza-search-overlay.html) | 6.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-search-overlay.css`](kodza-search-overlay.css) | 25.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-search-overlay.js`](kodza-search-overlay.js) | 26.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-search-overlay.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-search-overlay.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/search-overlay/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Search Overlay to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-search-overlay` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-search-overlay-fg` | `var(--kz-color-ink, #0a0a0a)` | the button |
| `--kz-search-overlay-line` | `color-mix(in srgb, var(--kz-search-overlay-fg) 14%, transparent)` |  |
| `--kz-search-overlay-bg` | `var(--kz-color-ink, #0a0a0a)` | the curtain |
| `--kz-search-overlay-on` | `var(--kz-color-page, #f2f2f0)` | its text |
| `--kz-search-overlay-muted` | `color-mix(in srgb, var(--kz-search-overlay-on) 60%, transparent)` |  |
| `--kz-search-overlay-rule` | `color-mix(in srgb, var(--kz-search-overlay-on) 18%, transparent)` |  |
| `--kz-search-overlay-soft` | `color-mix(in srgb, var(--kz-search-overlay-on) 10%, transparent)` | the highlight |
| `--kz-search-overlay-width` | `880px` | the column of the curtain |
| `--kz-search-overlay-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-search-overlay-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-search-overlay-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

- Attributes: `data-popular`, `data-source`, `data-tags` (e.g. `housing flats 2025`, `workspace office 2024`, `housing gardens 2024`, `retail market 2023`, `house housing 2023`, `budget housing cost money`)
- Events: `kodza:search`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-search-overlay {
    --kz-search-overlay-fg: #f2f2f0;
    --kz-search-overlay-bg: #f2f2f0;
    --kz-search-overlay-on: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Anywhere on the page | `/` | Opens the search, unless you are typing in a field |
| In the search field | `ArrowDown` / `ArrowUp` | Next or previous result, round and round |
|  | `Enter` | Opens the highlighted result, or searches the whole site |
| Anywhere, while it is open | `Escape` | Lifts the curtain, focus back on the magnifier |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
