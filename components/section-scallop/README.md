# Section Scallop

[![Section Scallop, live on kodza.dev](https://kodza.dev/anim/section-scallop/og.jpg)](https://kodza.dev/components/section-scallop/)

A section whose top edge is a row of half-circles, like a shop awning, that flatten together into a straight edge as it lands, tied to the scroll; scroll back up and they round out again.

**[Live demo](https://kodza.dev/components/section-scallop/)** · SVG & Drawing · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-section-scallop.html`](kodza-section-scallop.html) | 0.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-section-scallop.css`](kodza-section-scallop.css) | 8.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-section-scallop.js`](kodza-section-scallop.js) | 9.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-section-scallop.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-section-scallop.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/section-scallop/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Section Scallop to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-section-scallop` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-section-scallop-bg` | `var(--kz-color-ink, #0a0a0a)` | the section, and its edge |
| `--kz-section-scallop-ink` | `var(--kz-color-page, #f2f2f0)` | its title |
| `--kz-section-scallop-muted` | `color-mix(in srgb, var(--kz-section-scallop-ink) clamp(0%, var(--kz-text-muted, 62%) + 8%, 100%), transparent)` | its text |
| `--kz-section-scallop-depth` | `clamp(32px, 3.4vw, 48px)` | how deep the bumps are |
| `--kz-section-scallop-pad` | `clamp(72px, 9vw, 136px)` | the room above and below the content |
| `--kz-section-scallop-width` | `var(--kz-page-width, 1440px)` | the content's widest |
| `--kz-section-scallop-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-section-scallop {
    --kz-section-scallop-bg: #f2f2f0;
    --kz-section-scallop-ink: #0a0a0a;
    --kz-section-scallop-muted: rgba(10, 10, 10, 0.68);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
