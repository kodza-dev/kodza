# Places List

[![Places List, live on kodza.dev](https://kodza.dev/anim/places-list/og.jpg)](https://kodza.dev/components/places-list/)

Cities written large in grey: the one crossing the middle of the screen turns to ink, and a dot map glides to it, drawing the route from the last one.

**[Live demo](https://kodza.dev/components/places-list/)** · Contact · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-places-list.html`](kodza-places-list.html) | 1.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-places-list.css`](kodza-places-list.css) | 23.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-places-list.js`](kodza-places-list.js) | 22.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-places-list.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-places-list.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/places-list/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Places List to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-places-list` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-places-list-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-places-list-muted` | `color-mix(in srgb, var(--kz-places-list-ink) 46%, transparent)` | a place not being read: grey, still 3:1 for large text |
| `--kz-places-list-soft` | `color-mix(in srgb, var(--kz-places-list-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-places-list-line` | `color-mix(in srgb, var(--kz-places-list-ink) 12%, transparent)` |  |
| `--kz-places-list-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-places-list-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-places-list-space` | `clamp(56px, 7vw, 112px)` | above and below the section |
| `--kz-places-list-columns` | `minmax(0, 4fr) minmax(0, 8fr)` | the map, then the places |
| `--kz-places-list-gap` | `clamp(32px, 6vw, 96px)` |  |
| `--kz-places-list-size` | `calc(clamp(44px, 7.6vw, 116px) * var(--kz-font-display-scale, 1))` | a name |
| `--kz-places-list-duration` | `0.6s` |  |
| `--kz-places-list-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-places-list-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-places-list-map-size` | `380px` | the map's window, at most |
| `--kz-places-list-glide` | `1.2s` | the map travelling to the next place |
| `--kz-places-list-glide-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-places-list-land` | `0.3` | the land's dots, as an opacity of the ink |
| `--kz-places-list-top` | `0px` | a fixed header's height: the map sticks below it |
| `--kz-places-list-bg` | `var(--kz-color-page, #f2f2f0)` | behind the map, where it sticks over the list on a phone |

- Attributes: `data-lat` (e.g. `49.49`, `38.72`, `45.50`, `14.69`, `34.69`), `data-locale`, `data-lon` (e.g. `0.11`, `-9.14`, `-73.57`, `-17.44`, `135.50`), `data-tz` (e.g. `Europe/Paris`, `Europe/Lisbon`, `America/Toronto`, `Africa/Dakar`, `Asia/Tokyo`), `data-value`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-places-list {
    --kz-places-list-ink: #f2f2f0;
    --kz-places-list-bg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
