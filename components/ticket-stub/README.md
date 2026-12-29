# Ticket Stub

[![Ticket Stub, live on kodza.dev](https://kodza.dev/anim/ticket-stub/og.jpg)](https://kodza.dev/components/ticket-stub/)

An event ticket whose stub tears off along the perforation. Pull it or press the button and the seat is yours: the answer sits in the gap, with the calendar file and a way to give it back.

**[Live demo](https://kodza.dev/components/ticket-stub/)** · Contact · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-ticket-stub.html`](kodza-ticket-stub.html) | 2.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-ticket-stub.css`](kodza-ticket-stub.css) | 24.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-ticket-stub.js`](kodza-ticket-stub.js) | 13.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-ticket-stub.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-ticket-stub.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/ticket-stub/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Ticket Stub to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-ticket-stub]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-ticket-bg` | `var(--kz-color-ink, #0a0a0a)` | the ticket |
| `--kz-ticket-fg` | `var(--kz-color-page, #f2f2f0)` | what is printed on it |
| `--kz-ticket-answer` | `var(--kz-color-ink, #0a0a0a)` | the text in the gap, on the page itself |
| `--kz-ticket-width` | `min(1000px, var(--kz-page-width, 1440px))` |  |
| `--kz-ticket-height` | `308px` |  |
| `--kz-ticket-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-ticket-tilt` | `6.5deg` | how far the stub turns before it lets go |
| `--kz-ticket-roll` | `0.5s` | the words that change on the stub |
| `--kz-ticket-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-action` (e.g. `calendar`, `return`), `data-end` (e.g. `2027-01-22T22:00+01:00`), `data-event` (e.g. `Deploy on a Friday`), `data-kodza-ticket-stub`, `data-place` (e.g. `Room 2, Le Havre`), `data-seat` (e.g. `C7`), `data-start` (e.g. `2027-01-22T19:30+01:00`), `data-taken`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-ticket-stub {
    --kz-ticket-bg: #f2f2f0;
    --kz-ticket-fg: #0a0a0a;
    --kz-ticket-answer: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button of the stub | `Enter` / `Space` | Tears the stub off and moves on to Add to calendar |
| On Give it back | `Enter` / `Space` | Closes the ticket and goes back to Take a seat |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
