# Process List

[![Process List, live on kodza.dev](https://kodza.dev/anim/process-list/og.jpg)](https://kodza.dev/components/process-list/)

A method as a tight list pinned beside a sticky picture: the step being read turns to ink and unfolds its text, and its picture draws over the last one.

**[Live demo](https://kodza.dev/components/process-list/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-process-list.html`](kodza-process-list.html) | 2.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-process-list.css`](kodza-process-list.css) | 18.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-process-list.js`](kodza-process-list.js) | 10.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-process-list.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-process-list.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/process-list/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Process List to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-process-list` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-process-list-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-process-list-muted` | `color-mix(in srgb, var(--kz-process-list-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-process-list-glass` | `color-mix(in srgb, var(--kz-color-paper, #ffffff) 78%, transparent)` |  |
| `--kz-process-list-line` | `color-mix(in srgb, var(--kz-process-list-fg) 12%, transparent)` |  |
| `--kz-process-list-dim` | `1` | opacity of the steps not being read |
| `--kz-process-list-dim-fg` | `color-mix(in srgb, var(--kz-process-list-fg) 36%, transparent)` | their colour |
| `--kz-process-list-columns` | `minmax(0, 1.15fr) minmax(0, 1fr)` | the picture, then the steps (wider than 860px) |
| `--kz-process-list-gap` | `64px` | between the two |
| `--kz-process-list-top` | `10vh` |  |
| `--kz-process-list-height` | `80vh` |  |
| `--kz-process-list-step` | `45vh` | the scroll each step takes |
| `--kz-process-list-radius` | `calc(20px * var(--kz-radius-scale, 1))` |  |
| `--kz-process-list-duration` | `1s` | the picture changing; the counter's bars fill in half of it |
| `--kz-process-list-fade` | `0.5s` | a step lighting up or dimming; 0s = no motion |
| `--kz-process-list-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-process-list-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Events: `kodza:step`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-process-list {
    margin-top: 12vh;
  }

  .kodza-process-list {
    --kz-process-list-fg: #f2f2f0;
    --kz-process-list-muted: rgba(242, 242, 240, 0.62);
    --kz-process-list-glass: rgba(22, 22, 22, 0.72);
    --kz-process-list-line: rgba(255, 255, 255, 0.16);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
