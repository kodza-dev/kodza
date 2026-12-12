# Hero Avalanche

[![Hero Avalanche, live on kodza.dev](https://kodza.dev/anim/hero-avalanche/og.jpg)](https://kodza.dev/components/hero-avalanche/)

A Christmas hero in native WebGL: 3D baubles, gifts, candy canes and stars fall on the section, pile up under the title and move away from the pointer. One button drops more, the other clears the floor.

**[Live demo](https://kodza.dev/components/hero-avalanche/)** · Hero · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-hero-avalanche.html`](kodza-hero-avalanche.html) | 1.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-hero-avalanche.css`](kodza-hero-avalanche.css) | 14.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-hero-avalanche.js`](kodza-hero-avalanche.js) | 63.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-hero-avalanche.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-hero-avalanche.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/hero-avalanche/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Hero Avalanche to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-hero-avalanche` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-hero-avalanche-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-hero-avalanche-paper` | `var(--kz-color-page, #f2f2f0)` | the text of the solid button |
| `--kz-hero-avalanche-dim` | `color-mix(in srgb, var(--kz-hero-avalanche-ink) 62%, transparent)` |  |
| `--kz-hero-avalanche-soft` | `color-mix(in srgb, var(--kz-hero-avalanche-ink) 72%, transparent)` |  |
| `--kz-hero-avalanche-quiet` | `color-mix(in srgb, var(--kz-hero-avalanche-ink) 10%, var(--kz-hero-avalanche-paper))` | the second button |
| `--kz-hero-avalanche-bg` | `transparent` | set a colour and the ornaments reflect it |
| `--kz-hero-avalanche-height` | `clamp(620px, 56vw, 820px)` | the room the pile needs under the text |
| `--kz-hero-avalanche-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-hero-avalanche-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |
| `--kz-hero-avalanche-pad-top` | `clamp(72px, 9vw, 132px)` |  |
| `--kz-hero-avalanche-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-hero-avalanche-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-palette`, `data-seed`, `data-text-full`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-hero-avalanche {
    --kz-hero-avalanche-ink: #f2f2f0;
    --kz-hero-avalanche-paper: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
