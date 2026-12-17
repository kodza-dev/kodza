# Sticky Steps

[![Sticky Steps, live on kodza.dev](https://kodza.dev/anim/sticky-steps/og.jpg)](https://kodza.dev/components/sticky-steps/)

A picture pinned on one side, steps scrolling on the other, each one drawing its picture over the last. Or a tight list that unfolds only the step being read.

**[Live demo](https://kodza.dev/components/sticky-steps/)** · Scroll · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-sticky-steps.html`](kodza-sticky-steps.html) | 1.8 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-sticky-steps.css`](kodza-sticky-steps.css) | 19.5 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-sticky-steps.js`](kodza-sticky-steps.js) | 11.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-sticky-steps.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-sticky-steps.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/sticky-steps/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Explain how my product works with Kodza Sticky Steps.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-steps` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-steps-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-steps-muted` | `color-mix(in srgb, var(--kz-steps-fg) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-steps-glass` | `color-mix(in srgb, var(--kz-color-paper, #ffffff) 78%, transparent)` |  |
| `--kz-steps-line` | `color-mix(in srgb, var(--kz-steps-fg) 12%, transparent)` |  |
| `--kz-steps-dim` | `0.28` | opacity of the steps not being read: 1 keeps them whole |
| `--kz-steps-dim-fg` | `var(--kz-steps-fg)` | their colour: with --kz-steps-dim: 1, a muted one sets them apart and keeps AA contrast |
| `--kz-steps-columns` | `minmax(0, 1.15fr) minmax(0, 1fr)` | the picture, then the steps (wider than 860px) |
| `--kz-steps-gap` | `64px` | between the two |
| `--kz-steps-top` | `10vh` |  |
| `--kz-steps-height` | `80vh` |  |
| `--kz-steps-step` | `72vh` |  |
| `--kz-steps-radius` | `calc(20px * var(--kz-radius-scale, 1))` |  |
| `--kz-steps-duration` | `1s` | the picture changing; the counter's bars fill in half of it |
| `--kz-steps-fade` | `0.5s` | a step lighting up or dimming; 0s = no motion |
| `--kz-steps-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-steps-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-steps-list-step` | `45vh` | .kodza-steps--list: the scroll each step takes |

- Modifiers: `.kodza-steps--list`
- Events: `kodza:step`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-steps--list {
    margin-top: 12vh;
  }

  .kodza-steps {
    --kz-steps-fg: #f2f2f0;
    --kz-steps-muted: rgba(242, 242, 240, 0.62);
    --kz-steps-glass: rgba(22, 22, 22, 0.72);
    --kz-steps-line: rgba(255, 255, 255, 0.16);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
