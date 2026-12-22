# Air Mail

[![Air Mail, live on kodza.dev](https://kodza.dev/anim/air-mail/og.jpg)](https://kodza.dev/components/air-mail/)

A contact form written on a sheet of paper. Send folds it into a plane, the text still on its wings, that flies off behind the headline. An optional Undo holds the message and brings the plane back.

**[Live demo](https://kodza.dev/components/air-mail/)** · Contact · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-air-mail.html`](kodza-air-mail.html) | 1.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-air-mail.css`](kodza-air-mail.css) | 26.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-air-mail.js`](kodza-air-mail.js) | 34.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-air-mail.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-air-mail.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/air-mail/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Air Mail to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-air-mail` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-air-mail-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-air-mail-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-air-mail-pad-y` | `clamp(56px, 7vw, 96px)` |  |
| `--kz-air-mail-gap` | `72px` |  |
| `--kz-air-mail-sheet-width` | `460px` |  |
| `--kz-air-mail-sheet-height` | `580px` |  |
| `--kz-air-mail-paper` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-air-mail-fg` | `var(--kz-color-ink, #0a0a0a)` | what is written on the paper |
| `--kz-air-mail-error` | `var(--kz-color-error, var(--kz-air-mail-fg))` |  |
| `--kz-air-mail-button` | `var(--kz-color-accent, var(--kz-air-mail-fg))` |  |
| `--kz-air-mail-on-button` | `var(--kz-color-on-accent, var(--kz-air-mail-paper))` |  |
| `--kz-air-mail-shadow` | `1` | 0: no shadow under the plane |
| `--kz-air-mail-page-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-air-mail-slot` | `color-mix(in srgb, var(--kz-air-mail-page-fg) 4.5%, transparent)` |  |
| `--kz-air-mail-undo` | `var(--kz-color-accent, var(--kz-air-mail-page-fg))` |  |
| `--kz-air-mail-on-undo` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |

- Attributes: `data-drawn`, `data-email`, `data-failed`, `data-print`, `data-send`, `data-undo`
- Events: `kodza:submit`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-air-mail {
    --kz-air-mail-paper: #f2f2f0;
    --kz-air-mail-fg: #0a0a0a;
    --kz-air-mail-page-fg: #f2f2f0;
    --kz-air-mail-slot: rgba(255, 255, 255, 0.06);
    --kz-air-mail-on-undo: #0a0a0a;
    --kz-air-mail-shadow: 0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the From field | `Enter` | Sends the message, or shows what is missing |
| In the message | `Cmd/Ctrl+Enter` | Sends the message (Enter makes a new line) |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
