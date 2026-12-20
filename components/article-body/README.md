# Article Body

[![Article Body, live on kodza.dev](https://kodza.dev/anim/article-body/og.jpg)](https://kodza.dev/components/article-body/)

The body of a blog post styled in one block: a reading column, headings, lists, quotes, code and tables, wide and full pictures that leave the column, numbered captions, pictures that open as they scroll in.

**[Live demo](https://kodza.dev/components/article-body/)** · Blog & news · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-article-body.html`](kodza-article-body.html) | 4.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-article-body.css`](kodza-article-body.css) | 33.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-article-body.js`](kodza-article-body.js) | 10.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-article-body.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-article-body.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/article-body/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Article Body to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-article-body` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-article-body-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-article-body-text` | `color-mix(in srgb, var(--kz-article-body-ink) 80%, transparent)` |  |
| `--kz-article-body-muted` | `color-mix(in srgb, var(--kz-article-body-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-article-body-rule` | `color-mix(in srgb, var(--kz-article-body-ink) 12%, transparent)` |  |
| `--kz-article-body-tint` | `color-mix(in srgb, var(--kz-article-body-ink) 6%, transparent)` |  |
| `--kz-article-body-code-bg` | `var(--kz-article-body-ink)` | code blocks, inverted |
| `--kz-article-body-code-fg` | `var(--kz-color-paper, #fff)` |  |
| `--kz-article-body-size` | `18px` | body text |
| `--kz-article-body-leading` | `1.65` |  |
| `--kz-article-body-measure` | `calc(var(--kz-article-body-size) * 29)` | about 64 characters a line |
| `--kz-article-body-wide-width` | `min(1080px, var(--kz-page-width, 1440px))` | .alignwide pictures |
| `--kz-article-body-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | air at the screen edges |
| `--kz-article-body-flow` | `calc(var(--kz-article-body-size) * 1.25)` | space between paragraphs |
| `--kz-article-body-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-article-body-figure` | `"Fig. "` | the word before a caption's number |
| `--kz-article-body-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-article-body {
    --kz-article-body-ink: #f2f2f0;
    --kz-article-body-code-bg: #161616;
    --kz-article-body-code-fg: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
