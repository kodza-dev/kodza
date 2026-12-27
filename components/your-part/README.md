# Your Part

[![Your Part, live on kodza.dev](https://kodza.dev/anim/your-part/og.jpg)](https://kodza.dev/components/your-part/)

The steps of a project in a list, with a button that shows the client's share. A dark panel takes the right half and the client's steps cross over to it, with the time each one takes. A second click puts them back.

**[Live demo](https://kodza.dev/components/your-part/)** · Content sections · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-your-part.html`](kodza-your-part.html) | 2.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-your-part.css`](kodza-your-part.css) | 15.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-your-part.js`](kodza-your-part.js) | 7.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-your-part.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-your-part.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/your-part/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Your Part to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-your-part]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-your-part-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-your-part-line` | `color-mix(in srgb, var(--kz-your-part-fg) 14%, transparent)` |  |
| `--kz-your-part-fill` | `var(--kz-color-accent, var(--kz-your-part-fg))` | the button |
| `--kz-your-part-on-fill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` | its text |
| `--kz-your-part-panel` | `var(--kz-color-ink, #0a0a0a)` | the client's half |
| `--kz-your-part-on-panel` | `var(--kz-color-page, #f2f2f0)` | its text |
| `--kz-your-part-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-your-part-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-your-part-space` | `72px` | above and below, inside the panel too |
| `--kz-your-part-row` | `52px` | height of a step |
| `--kz-your-part-move` | `0.95s` |  |
| `--kz-your-part-step` | `55ms` | between two of the client's steps |
| `--kz-your-part-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |

- Attributes: `data-kodza-your-part`, `data-yours`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-your-part {
    --kz-your-part-fg: #f5f5f3;
    --kz-your-part-on-fill: #0a0a0a;
    --kz-your-part-panel: #f5f5f3;
    --kz-your-part-on-panel: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the button | `Enter` / `Space` | Show the client's part, or put the steps back |
|  | `Escape` | Put the steps back |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
