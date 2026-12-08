# CTA Split

[![CTA Split, live on kodza.dev](https://kodza.dev/anim/cta-split/og.jpg)](https://kodza.dev/components/cta-split/)

A call to action on the page's columns: a tight title on the left, a sentence, the button and a second link on the right. As it comes into view, a hairline draws and the title rises line by line.

**[Live demo](https://kodza.dev/components/cta-split/)** · CTA & Newsletter · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-cta-split.html`](kodza-cta-split.html) | 1.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-cta-split.css`](kodza-cta-split.css) | 16.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-cta-split.js`](kodza-cta-split.js) | 8.8 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-cta-split.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-cta-split.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/cta-split/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza CTA Split to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-cta-split` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-cta-split-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-cta-split-dim` | `color-mix(in srgb, var(--kz-cta-split-ink) 66%, transparent)` | the line on the right |
| `--kz-cta-split-faint` | `color-mix(in srgb, var(--kz-cta-split-ink) 60%, transparent)` | the label |
| `--kz-cta-split-rule` | `color-mix(in srgb, var(--kz-cta-split-ink) 14%, transparent)` | the hairline |
| `--kz-cta-split-bg` | `transparent` |  |
| `--kz-cta-split-accent` | `var(--kz-color-accent, var(--kz-cta-split-ink))` | the main button |
| `--kz-cta-split-on-accent` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-cta-split-accent-hover` | `color-mix(in srgb, var(--kz-cta-split-accent) 86.94%, var(--kz-cta-split-on-accent))` |  |
| `--kz-cta-split-width` | `var(--kz-page-width, 1440px)` | the content column: the page's, set by the site |
| `--kz-cta-split-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |
| `--kz-cta-split-pad-top` | `clamp(72px, 9vw, 140px)` |  |
| `--kz-cta-split-pad-bottom` | `clamp(72px, 9vw, 140px)` |  |
| `--kz-cta-split-gap` | `clamp(32px, 6vw, 96px)` | between the title and the right side |
| `--kz-cta-split-title-span` | `7fr` | the title's share of the width… |
| `--kz-cta-split-aside-span` | `5fr` | …and the right side's |
| `--kz-cta-split-size` | `clamp(40px, 6.2vw, 92px)` | the title |
| `--kz-cta-split-measure` | `440px` | the line on the right |
| `--kz-cta-split-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-cta-split-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-cta-split {
    --kz-cta-split-ink: #f2f2f0;
    --kz-cta-split-on-accent: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
