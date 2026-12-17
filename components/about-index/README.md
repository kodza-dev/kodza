# About Index

[![About Index, live on kodza.dev](https://kodza.dev/anim/about-index/og.jpg)](https://kodza.dev/components/about-index/)

An About page in one section: a sticky mono index that follows the reading, then intro, career rows on hairlines, awards, client names and contact.

**[Live demo](https://kodza.dev/components/about-index/)** · Team & about · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-about-index.html`](kodza-about-index.html) | 4.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-about-index.css`](kodza-about-index.css) | 31.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-about-index.js`](kodza-about-index.js) | 12.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-about-index.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-about-index.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/about-index/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza About Index to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-about-index` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-about-index-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-about-index-muted` | `color-mix(in srgb, var(--kz-about-index-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-about-index-line` | `color-mix(in srgb, var(--kz-about-index-ink) 12%, transparent)` |  |
| `--kz-about-index-bg` | `var(--kz-color-page, #f2f2f0)` | behind the stuck line of links, on a phone |
| `--kz-about-index-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-about-index-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-about-index-space` | `clamp(56px, 7vw, 112px)` | above and below the section |
| `--kz-about-index-columns` | `minmax(0, 3fr) minmax(0, 9fr)` | the index, then the parts |
| `--kz-about-index-gap` | `clamp(32px, 6vw, 96px)` |  |
| `--kz-about-index-measure` | `820px` | the widest a part gets |
| `--kz-about-index-top` | `32px` | where the index sticks, from the top of the screen |
| `--kz-about-index-part-gap` | `clamp(64px, 8vw, 128px)` | between two parts |
| `--kz-about-index-lead` | `calc(clamp(24px, 2.6vw, 36px) * var(--kz-font-display-scale, 1))` |  |
| `--kz-about-index-name-size` | `calc(clamp(22px, 2.3vw, 32px) * var(--kz-font-display-scale, 1))` | a name in the list |
| `--kz-about-index-mail` | `calc(clamp(30px, 4.2vw, 60px) * var(--kz-font-display-scale, 1))` |  |
| `--kz-about-index-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-about-index-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-about-index {
    --kz-about-index-ink: #f2f2f0;
    --kz-about-index-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
