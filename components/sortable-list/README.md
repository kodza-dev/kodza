# Sortable List

[![Sortable List, live on kodza.dev](https://kodza.dev/anim/sortable-list/og.jpg)](https://kodza.dev/components/sortable-list/)

A list visitors put in order by dragging its lines, with a mouse, a finger or the arrow keys. The others make room, the ranks roll, and the order goes with the form.

**[Live demo](https://kodza.dev/components/sortable-list/)** · Forms · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-sortable-list.html`](kodza-sortable-list.html) | 2.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-sortable-list.css`](kodza-sortable-list.css) | 18.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-sortable-list.js`](kodza-sortable-list.js) | 18.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-sortable-list.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-sortable-list.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/sortable-list/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Sortable List to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-sortable-list]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-sortable-list-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-sortable-list-muted` | `color-mix(in srgb, var(--kz-sortable-list-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-sortable-list-line` | `color-mix(in srgb, var(--kz-sortable-list-fg) 14%, transparent)` |  |
| `--kz-sortable-list-card` | `var(--kz-color-paper, #ffffff)` | the line in the hand |
| `--kz-sortable-list-width` | `min(1080px, var(--kz-page-width, 1440px))` |  |
| `--kz-sortable-list-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | 0px inside a form that has its own margins |
| `--kz-sortable-list-space` | `88px` | above and below, 0px inside a form |
| `--kz-sortable-list-row` | `76px` | height of a line, taller when its text wraps |
| `--kz-sortable-list-cut` | `56px` | height of the line of text that cuts the list |
| `--kz-sortable-list-size` | `clamp(20px, 2.9cqi, 32px)` | the text of a line |
| `--kz-sortable-list-move` | `0.38s` | the others making room |
| `--kz-sortable-list-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-sortable-list`, `data-place`
- Events: `kodza:sort`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-sortable-list {
    --kz-sortable-list-fg: #f2f2f0;
    --kz-sortable-list-card: #1a1a1a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a handle | `Space` | Picks the line up, then drops it |
|  | `Enter` | Same as Space |
| With a line picked up | `ArrowUp` | Moves it one place up |
|  | `ArrowDown` | Moves it one place down |
|  | `Escape` | Puts it back where it was |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
