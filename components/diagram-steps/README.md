# Diagram Steps

[![Diagram Steps, live on kodza.dev](https://kodza.dev/anim/diagram-steps/og.jpg)](https://kodza.dev/components/diagram-steps/)

A diagram of your own, explained step by step while the section stays pinned: boxes light up, links draw themselves, loops march, a bar jumps to any step.

**[Live demo](https://kodza.dev/components/diagram-steps/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-diagram-steps.html`](kodza-diagram-steps.html) | 5.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-diagram-steps.css`](kodza-diagram-steps.css) | 23.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-diagram-steps.js`](kodza-diagram-steps.js) | 15.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-diagram-steps.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-diagram-steps.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/diagram-steps/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Diagram Steps to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-diagram-steps]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-diagram-steps-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-diagram-steps-muted` | `color-mix(in srgb, var(--kz-diagram-steps-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-diagram-steps-text` | `color-mix(in srgb, var(--kz-diagram-steps-fg) 72%, transparent)` |  |
| `--kz-diagram-steps-card` | `var(--kz-color-paper, #ffffff)` | the boxes not reached yet |
| `--kz-diagram-steps-accent` | `var(--kz-color-accent, var(--kz-diagram-steps-fg))` | the box of the step being read |
| `--kz-diagram-steps-on-accent` | `var(--kz-color-on-accent, var(--kz-diagram-steps-card))` |  |
| `--kz-diagram-steps-line` | `color-mix(in srgb, var(--kz-diagram-steps-fg) 16%, transparent)` |  |
| `--kz-diagram-steps-rail` | `color-mix(in srgb, var(--kz-diagram-steps-fg) 12%, transparent)` |  |
| `--kz-diagram-steps-track` | `color-mix(in srgb, var(--kz-diagram-steps-fg) 14%, transparent)` |  |
| `--kz-diagram-steps-dim` | `0.32` | opacity of the box names not reached yet |
| `--kz-diagram-steps-node-radius` | `calc(14px * var(--kz-radius-scale, 1))` | in the SVG's units |
| `--kz-diagram-steps-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-diagram-steps-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-diagram-steps-columns` | `minmax(0, 0.8fr) minmax(0, 1.2fr)` | the text, then the diagram (900px and wider) |
| `--kz-diagram-steps-gap` | `80px` |  |
| `--kz-diagram-steps-screen` | `100svh` | the pinned stage |
| `--kz-diagram-steps-scroll` | `70svh` | the scroll that moves on by one step |
| `--kz-diagram-steps-fade` | `0.5s` | a box lighting up |
| `--kz-diagram-steps-draw` | `0.7s` | a link drawing itself, and its dot |
| `--kz-diagram-steps-march` | `1.1s` | one stride of a loop's dashes |
| `--kz-diagram-steps-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-diagram-steps-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |

- Attributes: `data-kodza-diagram-steps`, `data-step` (e.g. `2`, `3`, `4`, `5`, `1`)
- Events: `kodza:step`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-diagram-steps {
    --kz-diagram-steps-fg: #f2f2f0;
    --kz-diagram-steps-card: #161616;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a segment of the bar | `Enter` / `Space` | Scrolls to that step |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
