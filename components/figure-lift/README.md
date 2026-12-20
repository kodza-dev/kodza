# Figure Lift

[![Figure Lift, live on kodza.dev](https://kodza.dev/anim/figure-lift/og.jpg)](https://kodza.dev/components/figure-lift/)

The figure a sentence ends on leaves it as you scroll, grows on its way down and lands, very big, in the next section, where its caption and monthly bars arrive.

**[Live demo](https://kodza.dev/components/figure-lift/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-figure-lift.html`](kodza-figure-lift.html) | 2.2 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-figure-lift.css`](kodza-figure-lift.css) | 13.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-figure-lift.js`](kodza-figure-lift.js) | 8.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-figure-lift.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-figure-lift.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/figure-lift/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Figure Lift to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-figure-lift]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-figure-lift-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-figure-lift-muted` | `color-mix(in srgb, var(--kz-figure-lift-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-figure-lift-rule` | `color-mix(in srgb, var(--kz-figure-lift-ink) 12%, transparent)` |  |
| `--kz-figure-lift-gap` | `260px` | the air the figure crosses between the two sections |
| `--kz-figure-lift-chart` | `96px` | the height of the tallest bar |
| `--kz-figure-lift-duration` | `0.5s` | the caption and the bars arriving once it has landed |
| `--kz-figure-lift-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-figure-lift-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Attributes: `data-kodza-figure-lift`

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-figure-lift {
    --kz-figure-lift-ink: #f2f2f0;
  }

  .kodza-figure-lift {
    padding-bottom: 40px;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
