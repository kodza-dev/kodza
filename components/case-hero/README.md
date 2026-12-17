# Case Hero

[![Case Hero, live on kodza.dev](https://kodza.dev/anim/case-hero/og.jpg)](https://kodza.dev/components/case-hero/)

The top of a project page: the name very large, an indented intro, the facts as a dl on a hairline that draws itself, then a cover that opens from the top.

**[Live demo](https://kodza.dev/components/case-hero/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-case-hero.html`](kodza-case-hero.html) | 1.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-case-hero.css`](kodza-case-hero.css) | 24.5 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-case-hero.js`](kodza-case-hero.js) | 9.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-case-hero.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-case-hero.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/case-hero/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Case Hero to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-case-hero` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-case-hero-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-case-hero-dim` | `color-mix(in srgb, var(--kz-case-hero-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-case-hero-line` | `color-mix(in srgb, var(--kz-case-hero-ink) 16%, transparent)` |  |
| `--kz-case-hero-bg` | `transparent` |  |
| `--kz-case-hero-on-image` | `#f2f2f0` |  |
| `--kz-case-hero-shade` | `rgba(10, 10, 10, 0.78)` |  |
| `--kz-case-hero-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-case-hero-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-case-hero-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-case-hero-ratio` | `16 / 9` |  |
| `--kz-case-hero-cover-height` | `clamp(620px, 60vw, 900px)` |  |
| `--kz-case-hero-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-case-hero-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Modifiers: `.kodza-case-hero--cover`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-case-hero {
    --kz-case-hero-ink: #f2f2f0;
    --kz-case-hero-dim: rgba(242, 242, 240, 0.64);
    --kz-case-hero-line: rgba(242, 242, 240, 0.18);
  }

  .kodza-case-hero--cover {
    --kz-case-hero-ink: var(--kz-case-hero-on-image);
    --kz-case-hero-dim: rgba(242, 242, 240, 0.76);
    --kz-case-hero-line: rgba(242, 242, 240, 0.34);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
