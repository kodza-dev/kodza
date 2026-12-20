# Article Hero

[![Article Hero, live on kodza.dev](https://kodza.dev/anim/article-hero/og.jpg)](https://kodza.dev/components/article-hero/)

The top of a blog post: title rising line by line, standfirst, author, date, a reading time counted from the article, share buttons and a cover that opens.

**[Live demo](https://kodza.dev/components/article-hero/)** · Blog & news · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-article-hero.html`](kodza-article-hero.html) | 3.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-article-hero.css`](kodza-article-hero.css) | 33.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-article-hero.js`](kodza-article-hero.js) | 21.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-article-hero.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-article-hero.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/article-hero/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Article Hero to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-article-hero` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-article-hero-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-article-hero-paper` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-article-hero-dim` | `color-mix(in srgb, var(--kz-article-hero-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-article-hero-line` | `color-mix(in srgb, var(--kz-article-hero-ink) 16%, transparent)` |  |
| `--kz-article-hero-tint` | `color-mix(in srgb, var(--kz-article-hero-ink) 7%, transparent)` | under the share buttons |
| `--kz-article-hero-bg` | `transparent` |  |
| `--kz-article-hero-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-article-hero-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-article-hero-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-article-hero-ratio` | `16 / 9` |  |
| `--kz-article-hero-title-width` | `20ch` | a title wraps at this width, then balances its lines |
| `--kz-article-hero-avatar` | `28px` |  |
| `--kz-article-hero-action` | `36px` | the round share buttons |
| `--kz-article-hero-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-article-hero-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-article-hero`, `data-locale`, `data-share` (e.g. `copy`, `x`, `linkedin`), `data-target`, `data-title`, `data-url`
- Events: `kodza:share`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-article-hero {
    --kz-article-hero-ink: #f2f2f0;
    --kz-article-hero-paper: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On Copy link | `Enter` / `Space` | Copies the article's address, the label rolls to Link copied |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
