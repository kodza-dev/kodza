# Elastic Open

[![Elastic Open, live on kodza.dev](https://kodza.dev/anim/elastic-open/og.jpg)](https://kodza.dev/components/elastic-open/)

A project grid whose photos open in WebGL like a rubber sheet pulled by its edges: the far edge lags, the photo overshoots and settles, then its lines rise.

**[Live demo](https://kodza.dev/components/elastic-open/)** · Portfolio & projects · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-elastic-open.html`](kodza-elastic-open.html) | 5.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-elastic-open.css`](kodza-elastic-open.css) | 21.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-elastic-open.js`](kodza-elastic-open.js) | 22.7 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-elastic-open.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-elastic-open.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/elastic-open/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Elastic Open to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-elastic-open]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-elastic-open-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-elastic-open-bg` | `var(--kz-color-paper, #ffffff)` | the stage |
| `--kz-elastic-open-muted` | `color-mix(in srgb, var(--kz-elastic-open-fg) 62%, transparent)` |  |
| `--kz-elastic-open-line` | `color-mix(in srgb, var(--kz-elastic-open-fg) 10%, transparent)` |  |
| `--kz-elastic-open-slot` | `color-mix(in srgb, var(--kz-elastic-open-fg) 7%, transparent)` | an empty slot, while its photo is out |
| `--kz-elastic-open-on-image` | `#f2f2f0` | the project's text, on the photo |
| `--kz-elastic-open-button-bg` | `#f2f2f0` | Close, on the photo |
| `--kz-elastic-open-button-fg` | `#0a0a0a` |  |
| `--kz-elastic-open-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-elastic-open-thumb-radius` | `calc(12px * var(--kz-radius-scale, 1))` | the sheet keeps it as it leaves |
| `--kz-elastic-open-ratio` | `16 / 10` |  |
| `--kz-elastic-open-columns` | `3` |  |
| `--kz-elastic-open-columns-small` | `2` | below 640 px of width |
| `--kz-elastic-open-pad` | `24px` |  |
| `--kz-elastic-open-min-height` | `520px` | the open photo never gets smaller |
| `--kz-elastic-open-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kind` (e.g. `Housing`, `House`, `Offices`, `Market`, `Pool`, `Studio`), `data-kodza-elastic-open`, `data-name`, `data-place` (e.g. `Le Havre · 2025`, `Porto · 2024`, `Antwerp · 2025`, `Gdańsk · 2023`, `Dunkerque · 2026`, `Bilbao · 2024`), `data-src`, `data-text` (e.g. `Forty flats on a quay that floods. The ground floor is a car park on dry days and a basin twice a year.`, `One house, three floors, one window per floor. The river does the rest of the decoration.`, `A warehouse we did not demolish. The cranes stayed, the desks moved in under them.`, `A market hall with no stalls on Sundays. It turns out people come anyway, to sit.`, `Twenty-five metres of water under a roof that opens. Closed in storms, which is most of the year.`, `A studio raised on four legs, so the floor stays dry and the light comes in from under.`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-elastic-open {
    --kz-elastic-open-fg: #f2f2f0;
    --kz-elastic-open-bg: #161616;
    --kz-elastic-open-line: rgba(255, 255, 255, 0.12);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On an open project | `Escape` | Sends the photo back, focus returns to its thumbnail |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
