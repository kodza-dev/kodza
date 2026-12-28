# One Line

[![One Line, live on kodza.dev](https://kodza.dev/anim/one-line/og.jpg)](https://kodza.dev/components/one-line/)

Opens a page with a single loading line: it follows the page as it loads, then splits, and each copy becomes a rule of the page while the text opens between them. No photo needed. Any click, key or scroll skips it.

**[Live demo](https://kodza.dev/components/one-line/)** · Preloaders & transitions · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-one-line.html`](kodza-one-line.html) | 2.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-one-line.css`](kodza-one-line.css) | 15.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-one-line.js`](kodza-one-line.js) | 17.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-one-line.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-one-line.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/one-line/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza One Line to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-one-line]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-one-line-page` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-one-line-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-one-line-rule` | `var(--kz-one-line-ink)` | the loading line, then the rules |
| `--kz-one-line-height` | `100svh` |  |
| `--kz-one-line-title` | `1` | multiplies the size of the title |
| `--kz-one-line-side` | `max(var(--kz-page-gutter, clamp(16px, 2.8vw, 40px)), calc((100% - var(--kz-page-width, 1440px)) / 2))` |  |

- Attributes: `data-enter`, `data-kodza-one-line`, `data-kodza-one-line-state` (e.g. `played`, `seen`), `data-once`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-one-line {
    --kz-one-line-page: #0a0a0a;
    --kz-one-line-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Anywhere, while the intro plays | `Enter` / `Tab` | Skips the intro, like any other key |
|  | `Space` / `PageUp` / `PageDown` / `Home` / `End` / `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | Skips it too, the page stays where it is |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
