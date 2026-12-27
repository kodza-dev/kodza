# Room Setup

[![Room Setup, live on kodza.dev](https://kodza.dev/anim/room-setup/og.jpg)](https://kodza.dev/components/room-setup/)

A room plan drawn to scale with several seating layouts. Choosing one moves the same chairs and tables to their new places and the seat count follows.

**[Live demo](https://kodza.dev/components/room-setup/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-room-setup.html`](kodza-room-setup.html) | 1.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-room-setup.css`](kodza-room-setup.css) | 15.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-room-setup.js`](kodza-room-setup.js) | 19.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-room-setup.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-room-setup.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/room-setup/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Room Setup to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-room-setup]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-room-setup-fg` | `var(--kz-color-ink, #0a0a0a)` | walls, tables, text |
| `--kz-room-setup-fill` | `var(--kz-color-accent, var(--kz-room-setup-fg))` | the pill on the chosen setup |
| `--kz-room-setup-on-fill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` | its text |
| `--kz-room-setup-seat` | `var(--kz-color-page, #f2f2f0)` | the chairs, as the background behind them |
| `--kz-room-setup-muted` | `color-mix(in srgb, var(--kz-room-setup-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-room-setup-track` | `color-mix(in srgb, var(--kz-room-setup-fg) 8%, transparent)` | under the setups |
| `--kz-room-setup-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-room-setup-gap` | `72px` | between the text and the plan |
| `--kz-room-setup-walk` | `0.95s` | a chair, from one place to the next |
| `--kz-room-setup-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-depth` (e.g. `7`), `data-kodza-room-setup`, `data-layout` (e.g. `rows`, `u`, `groups`), `data-seats` (e.g. `60`, `16`, `40`), `data-width` (e.g. `12`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-room-setup {
    --kz-room-setup-fg: #f5f5f3;
    --kz-room-setup-on-fill: #0a0a0a;
    --kz-room-setup-seat: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the setups | `ArrowRight` / `ArrowDown` | Choose the next setup |
|  | `ArrowLeft` / `ArrowUp` | Choose the previous setup |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
