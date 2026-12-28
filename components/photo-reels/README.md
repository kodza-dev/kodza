# Photo Reels

[![Photo Reels, live on kodza.dev](https://kodza.dev/anim/photo-reels/og.jpg)](https://kodza.dev/components/photo-reels/)

Opens a page on its own photos: they spin in columns while the hero loads, then the columns stop one by one, each on its slice of the hero photo, which comes together. Any click, key or scroll skips it.

**[Live demo](https://kodza.dev/components/photo-reels/)** · Preloaders & transitions · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-photo-reels.html`](kodza-photo-reels.html) | 1.7 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-photo-reels.css`](kodza-photo-reels.css) | 15.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-photo-reels.js`](kodza-photo-reels.js) | 18.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-photo-reels.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-photo-reels.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/photo-reels/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Photo Reels to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-photo-reels]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-photo-reels-page` | `var(--kz-color-page, #f2f2f0)` | behind the reels, and between them |
| `--kz-photo-reels-text` | `#0a0a0a` | on the photo |
| `--kz-photo-reels-text-small` | `#f2f2f0` | on a phone, the copy stands lower on the photo |
| `--kz-photo-reels-height` | `100svh` |  |
| `--kz-photo-reels-title` | `1` | multiplies the size of the title |
| `--kz-photo-reels-focus` | `50% 0` | the point of the photo that stays in frame |
| `--kz-photo-reels-focus-small` | `30% 60%` |  |
| `--kz-photo-reels-side` | `max(var(--kz-page-gutter, clamp(16px, 2.8vw, 40px)), calc((100% - var(--kz-page-width, 1440px)) / 2))` |  |

- Attributes: `data-enter`, `data-kodza-photo-reels`, `data-kodza-photo-reels-state` (e.g. `played`, `seen`), `data-once`, `data-photos` (e.g. `
  https://kodza.dev/media/kz-columns-dark-1400.webp
  https://kodza.dev/media/kz-arch-1400.webp
  https://kodza.dev/media/kz-scroll-dark-1400.webp
  https://kodza.dev/media/kz-overflow-1400.webp
  https://kodza.dev/media/kz-clamp-dark-1400.webp
  https://kodza.dev/media/kz-radius-1400.webp
  https://kodza.dev/media/kz-block-dark-1400.webp
  https://kodza.dev/media/kz-center-1400.webp
  https://kodza.dev/media/kz-repeat-1400.webp
  https://kodza.dev/media/kz-arch-dark-1400.webp
  https://kodza.dev/media/kz-columns-1400.webp
  https://kodza.dev/media/kz-float-dark-1400.webp`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-photo-reels {
    --kz-photo-reels-page: #0a0a0a;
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
