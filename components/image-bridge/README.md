# Image Bridge

[![Image Bridge, live on kodza.dev](https://kodza.dev/anim/image-bridge/og.jpg)](https://kodza.dev/components/image-bridge/)

One picture for two sections. Pinned mid-screen while you scroll, it slides from one column to the other and reframes from 4:5 to 3:2 as the ground turns from one tone to the next. Plays back on the way up.

**[Live demo](https://kodza.dev/components/image-bridge/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-image-bridge.html`](kodza-image-bridge.html) | 3.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-image-bridge.css`](kodza-image-bridge.css) | 26.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-image-bridge.js`](kodza-image-bridge.js) | 13.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-image-bridge.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-image-bridge.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/image-bridge/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Image Bridge to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-image-bridge]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-image-bridge-from` | `var(--kz-color-page, #f2f2f0)` | the first section's ground… |
| `--kz-image-bridge-from-ink` | `var(--kz-color-ink, #0a0a0a)` | …and its text |
| `--kz-image-bridge-to` | `var(--kz-color-ink, #0a0a0a)` | the second section's ground… |
| `--kz-image-bridge-to-ink` | `var(--kz-color-page, #f2f2f0)` | …and its text |
| `--kz-image-bridge-from-ratio` | `4 / 5` | the frame the picture leaves |
| `--kz-image-bridge-to-ratio` | `3 / 2` | the frame it lands in |
| `--kz-image-bridge-gap` | `168px` | the air on each side of the line between the sections |
| `--kz-image-bridge-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-image-bridge-duration` | `0.35s` | the text changing ink |
| `--kz-image-bridge-roll` | `0.55s` | the caption rolling |
| `--kz-image-bridge-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-image-bridge-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |
| `--kz-image-bridge-ink` | `var(--kz-image-bridge-from-ink)` |  |

- Attributes: `data-header-tone`, `data-kodza-image-bridge`
- Events: `kodza:tone`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-image-bridge {
    --kz-image-bridge-from: #0a0a0a;
    --kz-image-bridge-from-ink: #f2f2f0;
    --kz-image-bridge-to: #f2f2f0;
    --kz-image-bridge-to-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
