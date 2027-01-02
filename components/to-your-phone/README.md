# To Your Phone

[![To Your Phone, live on kodza.dev](https://kodza.dev/anim/to-your-phone/og.jpg)](https://kodza.dev/components/to-your-phone/)

A button that opens into a QR code drawn in the page: directions, a phone call or a contact to save. Pick another line and the code rewrites itself. On a phone, the links act directly.

**[Live demo](https://kodza.dev/components/to-your-phone/)** · Contact · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-to-your-phone.html`](kodza-to-your-phone.html) | 1.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-to-your-phone.css`](kodza-to-your-phone.css) | 16.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-to-your-phone.js`](kodza-to-your-phone.js) | 20.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-to-your-phone.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-to-your-phone.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/to-your-phone/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza To Your Phone to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-to-your-phone]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-phone-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-phone-muted` | `color-mix(in srgb, var(--kz-phone-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-phone-line` | `color-mix(in srgb, var(--kz-phone-fg) 14%, transparent)` |  |
| `--kz-phone-bg` | `var(--kz-color-accent, var(--kz-phone-fg))` | the button |
| `--kz-phone-on-bg` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-phone-code` | `#0a0a0a` | dark squares on a light ground, in both themes: a camera needs it |
| `--kz-phone-code-bg` | `#ffffff` |  |
| `--kz-phone-size` | `360px` | the code, once open |
| `--kz-phone-height` | `52px` | the button |
| `--kz-phone-radius` | `calc(16px * var(--kz-radius-scale, 1))` | the corners of the code |
| `--kz-phone-title` | `clamp(56px, 9vw, 136px)` |  |
| `--kz-phone-gap` | `clamp(40px, 9vw, 160px)` |  |
| `--kz-phone-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-code`, `data-kodza-to-your-phone`, `data-note` (e.g. `Opens the map.`, `Calls the kitchen.`, `Saves the contact.`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-to-your-phone {
    --kz-phone-fg: #f2f2f0;
    --kz-phone-bg: #ffffff;
    --kz-phone-on-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Opens the code, or folds it back into the button |
|  | `Escape` | Folds the code back into the button |
| On a line | `Enter` | Shows its code, then follows the link when pressed again |
|  | `Escape` | Folds the code back and returns to the button |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
