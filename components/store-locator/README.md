# Store Locator

[![Store Locator, live on kodza.dev](https://kodza.dev/anim/store-locator/og.jpg)](https://kodza.dev/components/store-locator/)

A list of places with the map of the one you pick: open or closed right now from each place's hours, filters by service, and Near me sorting by distance.

**[Live demo](https://kodza.dev/components/store-locator/)** · Data display · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-store-locator.html`](kodza-store-locator.html) | 4.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-store-locator.css`](kodza-store-locator.css) | 44.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-store-locator.js`](kodza-store-locator.js) | 40.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-store-locator.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-store-locator.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/store-locator/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Store Locator to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-store-locator` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-store-locator-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-store-locator-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-store-locator-ink` | `var(--kz-color-accent, var(--kz-store-locator-fg))` | the chosen filter, Near me, the pin |
| `--kz-store-locator-on-ink` | `var(--kz-color-on-accent, var(--kz-store-locator-bg))` |  |
| `--kz-store-locator-muted` | `color-mix(in srgb, var(--kz-store-locator-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-store-locator-border` | `color-mix(in srgb, var(--kz-store-locator-fg) 10%, transparent)` |  |
| `--kz-store-locator-highlight` | `color-mix(in srgb, var(--kz-store-locator-fg) 6%, transparent)` | under the chosen place |
| `--kz-store-locator-map-bg` | `color-mix(in srgb, var(--kz-store-locator-fg) 6%, var(--kz-store-locator-bg))` | while the map loads |
| `--kz-store-locator-map-filter` | `grayscale(1) contrast(1.05)` | "none" for the map in its own colours |
| `--kz-store-locator-height` | `600px` | the list and the map side by side |
| `--kz-store-locator-sticky-top` | `8px` | on a narrow screen the map stays in view over the list: the height of a fixed header goes here |
| `--kz-store-locator-mono` | `var(--kz-font-mono, ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-store-locator-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-filter`, `data-hours` (e.g. `mon-sat 10:00-19:30`, `tue-sat 10:00-19:00`, `mon-fri 09:00-18:30`, `mon-fri 09:00-19:00; sat 10:00-17:00`, `mon-fri 09:30-18:00`, `mon-sun 10:00-22:00`), `data-lat` (e.g. `48.8722`, `47.2060`, `49.4431`, `49.4873`, `49.1818`, `50.8262`), `data-lon` (e.g. `2.3636`, `-1.5560`, `1.0890`, `0.1288`, `-0.3528`, `-0.1396`), `data-now`, `data-origin`, `data-span`, `data-start`, `data-timezone` (e.g. `Europe/Paris`, `Europe/London`), `data-unit`
- Events: `kodza:select`, `kodza:filter`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-store-locator {
    --kz-store-locator-bg: #161616;
    --kz-store-locator-fg: #f2f2f0;
    --kz-store-locator-on-ink: #0a0a0a;
    --kz-store-locator-map-filter: grayscale(1) invert(1) brightness(1.8) contrast(0.92);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
