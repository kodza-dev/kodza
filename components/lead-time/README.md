# Lead Time

[![Lead Time, live on kodza.dev](https://kodza.dev/anim/lead-time/og.jpg)](https://kodza.dev/components/lead-time/)

The steps of a project as bars drawn to scale. Click When and they cut themselves into a real calendar: pick the start day, the title gives the day it ends, weekends and closed days skipped.

**[Live demo](https://kodza.dev/components/lead-time/)** · Feature sections · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-lead-time.html`](kodza-lead-time.html) | 1.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-lead-time.css`](kodza-lead-time.css) | 31.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-lead-time.js`](kodza-lead-time.js) | 33.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-lead-time.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-lead-time.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/lead-time/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Lead Time to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-lead-time` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-lead-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-lead-page` | `var(--kz-color-page, #f2f2f0)` | the background the component sits on |
| `--kz-lead-fill` | `var(--kz-color-accent, var(--kz-lead-ink))` | bars, switch, link |
| `--kz-lead-on-fill` | `var(--kz-color-on-accent, var(--kz-lead-page))` | text on them |
| `--kz-lead-muted` | `color-mix(in srgb, var(--kz-lead-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-lead-line` | `color-mix(in srgb, var(--kz-lead-ink) 14%, var(--kz-lead-page))` |  |
| `--kz-lead-radius` | `calc(10px * var(--kz-radius-scale, 1))` | corner of a day |
| `--kz-lead-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-lead-step` | `116px` | height of a step, on a computer and on a tablet |
| `--kz-lead-step-small` | `137px` | the same on a phone |
| `--kz-lead-height` | `max(calc(var(--kz-lead-count, 4) * var(--kz-lead-step)), var(--kz-lead-fit, 0px))` |  |

- Attributes: `data-closed`, `data-days` (e.g. `3`, `8`, `10`), `data-lead`, `data-locale` (e.g. `en-GB`), `data-text-done` (e.g. `Live`), `data-week` (e.g. `5`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-lead-time {
    --kz-lead-ink: #f2f2f0;
    --kz-lead-page: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a day of the calendar | `ArrowRight` / `ArrowLeft` | Next or previous day one can start |
|  | `ArrowDown` / `ArrowUp` | Same day, a week later or earlier |
|  | `Enter` | Starts the project that day |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
