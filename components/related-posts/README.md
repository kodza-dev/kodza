# Related Posts

[![Related Posts, live on kodza.dev](https://kodza.dev/anim/related-posts/og.jpg)](https://kodza.dev/components/related-posts/)

The end of an article: related posts as titles on thin rules, with a group of three pictures beside them that wipes to the post you point at, one picture after the other.

**[Live demo](https://kodza.dev/components/related-posts/)** · Blog & news · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-related-posts.html`](kodza-related-posts.html) | 2.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-related-posts.css`](kodza-related-posts.css) | 24.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-related-posts.js`](kodza-related-posts.js) | 13.4 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-related-posts.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-related-posts.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/related-posts/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Related Posts to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-related-posts` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-related-posts-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-related-posts-muted` | `color-mix(in srgb, var(--kz-related-posts-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-related-posts-dim` | `color-mix(in srgb, var(--kz-related-posts-ink) 26%, transparent)` | the other titles, while one is pointed at |
| `--kz-related-posts-line` | `color-mix(in srgb, var(--kz-related-posts-ink) 12%, transparent)` |  |
| `--kz-related-posts-placeholder` | `color-mix(in srgb, var(--kz-related-posts-ink) 6%, transparent)` |  |
| `--kz-related-posts-glass` | `color-mix(in srgb, var(--kz-color-paper, #ffffff) 70%, transparent)` | the chip on the big picture |
| `--kz-related-posts-title-size` | `calc(clamp(28px, 3.2vw, 40px) * var(--kz-font-display-scale, 1))` |  |
| `--kz-related-posts-size` | `calc(clamp(20px, 2.2vw, 26px) * var(--kz-font-display-scale, 1))` |  |
| `--kz-related-posts-columns` | `minmax(0, 1fr) auto auto` | title, kind, date |
| `--kz-related-posts-gap` | `24px` | between the columns |
| `--kz-related-posts-panel` | `360px` | the group of pictures beside the list |
| `--kz-related-posts-ratio` | `5 / 4` | of the whole group |
| `--kz-related-posts-split` | `1.6fr 1fr` | the big picture, then the two small ones |
| `--kz-related-posts-spacing` | `8px` | between the pictures |
| `--kz-related-posts-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-related-posts-sticky` | `24px` | where the group stops from the top of the screen in a long list |
| `--kz-related-posts-nudge` | `12px` |  |
| `--kz-related-posts-thumb` | `64px` | the picture in each row, on touch and in narrow columns |
| `--kz-related-posts-inline` | `720px` | narrower than this, or on touch: a picture in each row |
| `--kz-related-posts-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-images` (e.g. `https://kodza.dev/media/kz-columns-1400.webp, https://kodza.dev/media/kz-room-1400.webp, https://kodza.dev/media/kz-float-1400.webp`, `https://kodza.dev/media/kz-clamp-1400.webp, https://kodza.dev/media/kz-steps-1400.webp, https://kodza.dev/media/kz-stack-1400.webp`, `https://kodza.dev/media/kz-arch-1400.webp, https://kodza.dev/media/kz-layer-1400.webp, https://kodza.dev/media/kz-inset-1400.webp`, `https://kodza.dev/media/kz-scroll-1400.webp, https://kodza.dev/media/kz-overflow-1400.webp, https://kodza.dev/media/kz-gap-1400.webp`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-related-posts {
    --kz-related-posts-ink: #f2f2f0;
    --kz-related-posts-muted: rgba(242, 242, 240, 0.62);
    --kz-related-posts-dim: rgba(242, 242, 240, 0.26);
    --kz-related-posts-line: rgba(255, 255, 255, 0.12);
    --kz-related-posts-placeholder: rgba(255, 255, 255, 0.06);
    --kz-related-posts-glass: rgba(10, 10, 10, 0.6);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On an article | `Tab` / `Shift+Tab` | Moves between articles, the pictures follow the focus |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
