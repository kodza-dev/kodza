# Status List

[![Status List, live on kodza.dev](https://kodza.dev/anim/status-list/og.jpg)](https://kodza.dev/components/status-list/)

A status page in one list: each service with its state and its last days as bars that rise in turn; point at a day and its date and state roll in under them.

**[Live demo](https://kodza.dev/components/status-list/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-status-list.html`](kodza-status-list.html) | 1.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-status-list.css`](kodza-status-list.css) | 16.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-status-list.js`](kodza-status-list.js) | 14.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-status-list.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-status-list.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/status-list/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Status List to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-status-list` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-status-list-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-status-list-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-status-list-muted` | `color-mix(in srgb, var(--kz-status-list-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-status-list-border` | `color-mix(in srgb, var(--kz-status-list-fg) 10%, transparent)` |  |
| `--kz-status-list-grid` | `color-mix(in srgb, var(--kz-status-list-fg) 8%, transparent)` | the lines between services |
| `--kz-status-list-fill` | `var(--kz-color-accent, var(--kz-status-list-fg))` | a clear day |
| `--kz-status-list-track` | `color-mix(in srgb, var(--kz-status-list-fg) 45%, transparent)` | the outline of a day that is not full |
| `--kz-status-list-bar` | `28px` | how tall a day is |
| `--kz-status-list-gap` | `3px` | between two days |
| `--kz-status-list-dim` | `0.28` | the other days, while one is pointed at |
| `--kz-status-list-pad` | `28px` |  |
| `--kz-status-list-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-status-list-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-d`, `data-days` (e.g. `oooooooooooooooooooooooooooooo`, `oooooooooooxdooooooooooooooooo`, `oooooooooooooooooooodooooooodd`, `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`, `ooooooooooooooooooooooooooommm`), `data-end`, `data-status` (e.g. `degraded`, `outage`, `maintenance`, `operational`), `data-uptime` (e.g. `99.94`, `99.71`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-status-list {
    --kz-status-list-bg: #161616;
    --kz-status-list-fg: #f2f2f0;
    --kz-status-list-muted: rgba(242, 242, 240, 0.6);
    --kz-status-list-border: rgba(255, 255, 255, 0.12);
    --kz-status-list-grid: rgba(255, 255, 255, 0.08);
    --kz-status-list-fill: #f2f2f0;
    --kz-status-list-track: rgba(242, 242, 240, 0.45);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a service's days | `ArrowLeft` / `ArrowRight` | Previous or next day, read out with its state |
|  | `Home` / `End` | Oldest day or today |
|  | `Escape` | Back to the availability |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
