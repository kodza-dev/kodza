# History Timeline

[![History Timeline, live on kodza.dev](https://kodza.dev/anim/history-timeline/og.jpg)](https://kodza.dev/components/history-timeline/)

A company history on one rail: an ink dot glides between the dates, the large year rolls digit by digit, and the text and picture slide in from the side you go to.

**[Live demo](https://kodza.dev/components/history-timeline/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-history-timeline.html`](kodza-history-timeline.html) | 3.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-history-timeline.css`](kodza-history-timeline.css) | 27.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-history-timeline.js`](kodza-history-timeline.js) | 17.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-history-timeline.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-history-timeline.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/history-timeline/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza History Timeline to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-history-timeline` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-history-timeline-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-history-timeline-muted` | `color-mix(in srgb, var(--kz-history-timeline-fg) clamp(0%, var(--kz-text-muted, 62%) + 2%, 100%), transparent)` |  |
| `--kz-history-timeline-dim` | `color-mix(in srgb, var(--kz-history-timeline-fg) 45%, transparent)` |  |
| `--kz-history-timeline-line` | `color-mix(in srgb, var(--kz-history-timeline-fg) 16%, transparent)` |  |
| `--kz-history-timeline-soft` | `color-mix(in srgb, var(--kz-history-timeline-fg) 6%, transparent)` |  |
| `--kz-history-timeline-ink` | `var(--kz-color-accent, var(--kz-history-timeline-fg))` | the dot, the filled rail, the buttons |
| `--kz-history-timeline-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-history-timeline-year` | `128px` | the large date; 60% of it on a narrow block |
| `--kz-history-timeline-ratio` | `4 / 3` | the picture frame |
| `--kz-history-timeline-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-history-timeline-gap` | `64px` | between the text and the picture |
| `--kz-history-timeline-stop` | `76px` | the least room a date takes on the rail, which scrolls past it |
| `--kz-history-timeline-control` | `40px` |  |
| `--kz-history-timeline-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-history-timeline-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-start`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-history-timeline {
    --kz-history-timeline-fg: #f2f2f0;
    --kz-history-timeline-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the rail of dates or the two buttons | `ArrowLeft` / `ArrowRight` | Previous or next date |
|  | `Home` / `End` | First or last date |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
