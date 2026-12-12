# Browser Frame

[![Browser Frame, live on kodza.dev](https://kodza.dev/anim/browser-frame/og.jpg)](https://kodza.dev/components/browser-frame/)

A browser window drawn in CSS around a full-page capture, which scrolls inside it on hover or focus at a steady pace, with a scroll marker, then runs back up. Phone variant.

**[Live demo](https://kodza.dev/components/browser-frame/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-browser-frame.html`](kodza-browser-frame.html) | 1.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-browser-frame.css`](kodza-browser-frame.css) | 12.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-browser-frame.js`](kodza-browser-frame.js) | 8.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-browser-frame.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-browser-frame.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/browser-frame/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Browser Frame to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-browser-frame` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-browser-frame-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-browser-frame-bg` | `var(--kz-color-paper, #ffffff)` | the window |
| `--kz-browser-frame-muted` | `color-mix(in srgb, var(--kz-browser-frame-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-browser-frame-border` | `color-mix(in srgb, var(--kz-browser-frame-fg) 10%, transparent)` |  |
| `--kz-browser-frame-dot` | `color-mix(in srgb, var(--kz-browser-frame-fg) 14%, transparent)` |  |
| `--kz-browser-frame-url-bg` | `color-mix(in srgb, var(--kz-browser-frame-fg) 5%, transparent)` |  |
| `--kz-browser-frame-screen` | `color-mix(in srgb, var(--kz-browser-frame-fg) 5%, var(--kz-browser-frame-bg))` | behind the capture while it loads |
| `--kz-browser-frame-ring` | `var(--kz-browser-frame-fg)` |  |
| `--kz-browser-frame-shadow` | `0 1px 2px rgba(0, 0, 0, 0.04), 0 24px 64px rgba(0, 0, 0, 0.08)` |  |
| `--kz-browser-frame-marker` | `rgba(10, 10, 10, 0.45)` | the scroll marker, on the capture |
| `--kz-browser-frame-marker-track` | `rgba(10, 10, 10, 0.08)` |  |
| `--kz-browser-frame-device` | `#0a0a0a` | the phone's body |
| `--kz-browser-frame-device-edge` | `transparent` | a line around the phone, for dark pages |
| `--kz-browser-frame-radius` | `calc(14px * var(--kz-radius-scale, 1))` |  |
| `--kz-browser-frame-ratio` | `16 / 10` | the window's screen |
| `--kz-browser-frame-phone-ratio` | `9 / 19.5` |  |
| `--kz-browser-frame-phone-radius` | `calc(44px * var(--kz-radius-scale, 1))` |  |
| `--kz-browser-frame-phone-width` | `260px` |  |
| `--kz-browser-frame-status` | `var(--kz-browser-frame-screen)` | the phone's status bar: match the top of your capture |

- Modifiers: `.kodza-browser-frame--phone`
- Attributes: `data-speed`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-browser-frame {
    --kz-browser-frame-fg: #f2f2f0;
    --kz-browser-frame-bg: #161616;
    --kz-browser-frame-border: rgba(255, 255, 255, 0.12);
    --kz-browser-frame-device-edge: rgba(255, 255, 255, 0.14);
    --kz-browser-frame-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
