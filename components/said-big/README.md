# Said Big

[![Said Big, live on kodza.dev](https://kodza.dev/anim/said-big/og.jpg)](https://kodza.dev/components/said-big/)

Opens a page on its first sentence: the words of the title come one by one, each across the whole screen, then go to their place in the title. The photo, optional, comes in last. Any click, key or scroll skips it.

**[Live demo](https://kodza.dev/components/said-big/)** · Preloaders & transitions · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-said-big.html`](kodza-said-big.html) | 1.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-said-big.css`](kodza-said-big.css) | 16.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-said-big.js`](kodza-said-big.js) | 17.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-said-big.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-said-big.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/said-big/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Said Big to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-said-big]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-said-big-page` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-said-big-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-said-big-button` | `var(--kz-color-accent, var(--kz-said-big-ink))` |  |
| `--kz-said-big-on-button` | `var(--kz-color-on-accent, var(--kz-said-big-page))` |  |
| `--kz-said-big-height` | `100svh` |  |
| `--kz-said-big-title` | `1` | multiplies the size of the title |
| `--kz-said-big-photo` | `260px` | the photo never gets lower than this: the hero grows instead |
| `--kz-said-big-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-said-big-focus` | `50% 62%` | the point of the photo that stays in frame |
| `--kz-said-big-focus-small` | `0 62%` | the same, on a phone |
| `--kz-said-big-side` | `max(var(--kz-page-gutter, clamp(16px, 2.8vw, 40px)), calc((100% - var(--kz-page-width, 1440px)) / 2))` |  |

- Attributes: `data-enter`, `data-kodza-said-big`, `data-kodza-said-big-state` (e.g. `played`, `seen`), `data-once`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-said-big {
    --kz-said-big-page: #0a0a0a;
    --kz-said-big-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Anywhere, while the intro plays | `Enter` / `Tab` | Skips the intro, like any other key |
|  | `Space` / `PageUp` / `PageDown` / `Home` / `End` / `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | Skips it too, the page stays where it is |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
