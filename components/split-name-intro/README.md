# Split Name Intro

[![Split Name Intro, live on kodza.dev](https://kodza.dev/anim/split-name-intro/og.jpg)](https://kodza.dev/components/split-name-intro/)

Opens a page on its brand name: the letters rise in one huge word, it cuts in two, and the hero's picture comes through the gap to fill the screen. Both halves stay. Any click, key or scroll skips it.

**[Live demo](https://kodza.dev/components/split-name-intro/)** · Preloaders & transitions · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-split-name-intro.html`](kodza-split-name-intro.html) | 1.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-split-name-intro.css`](kodza-split-name-intro.css) | 16.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-split-name-intro.js`](kodza-split-name-intro.js) | 18.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-split-name-intro.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-split-name-intro.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/split-name-intro/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Split Name Intro to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-split-name-intro]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-split-name-intro-page` | `var(--kz-color-page, #f2f2f0)` | behind the name while it is alone |
| `--kz-split-name-intro-ink` | `var(--kz-color-ink, #0a0a0a)` | the name on that page |
| `--kz-split-name-intro-text` | `#f2f2f0` | everything written on the picture |
| `--kz-split-name-intro-veil` | `rgba(10, 10, 10, 0.34)` | under the text, top and bottom |
| `--kz-split-name-intro-button` | `#f2f2f0` |  |
| `--kz-split-name-intro-on-button` | `#0a0a0a` |  |
| `--kz-split-name-intro-letters` | `3` | letters in your longest half: it sizes the name |
| `--kz-split-name-intro-height` | `100svh` |  |
| `--kz-split-name-intro-focus` | `50% 42%` | the point of the picture that stays in frame |
| `--kz-split-name-intro-side` | `max(var(--kz-page-gutter, clamp(16px, 2.8vw, 40px)), calc((100% - var(--kz-page-width, 1440px)) / 2))` |  |

- Attributes: `data-enter`, `data-kodza-split-name-intro`, `data-kodza-split-name-intro-state` (e.g. `played`, `seen`), `data-once`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-split-name-intro {
    --kz-split-name-intro-page: #0a0a0a;
    --kz-split-name-intro-ink: #f2f2f0;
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
