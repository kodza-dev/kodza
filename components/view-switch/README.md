# View Switch

[![View Switch, live on kodza.dev](https://kodza.dev/anim/view-switch/og.jpg)](https://kodza.dev/components/view-switch/)

A project list that switches between a grid and a list with a segmented control. Every picture, name and year glides to its new place, one after the other. Real radio buttons underneath.

**[Live demo](https://kodza.dev/components/view-switch/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-view-switch.html`](kodza-view-switch.html) | 4.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-view-switch.css`](kodza-view-switch.css) | 19.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-view-switch.js`](kodza-view-switch.js) | 12.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-view-switch.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-view-switch.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/view-switch/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza View Switch to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-view-switch` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-view-switch-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-view-switch-bg` | `var(--kz-color-paper, #ffffff)` | the switch |
| `--kz-view-switch-muted` | `color-mix(in srgb, var(--kz-view-switch-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-view-switch-line` | `color-mix(in srgb, var(--kz-view-switch-fg) 12%, transparent)` |  |
| `--kz-view-switch-border` | `color-mix(in srgb, var(--kz-view-switch-fg) 10%, transparent)` |  |
| `--kz-view-switch-placeholder` | `color-mix(in srgb, var(--kz-view-switch-fg) 8%, transparent)` |  |
| `--kz-view-switch-ink` | `var(--kz-color-accent, var(--kz-view-switch-fg))` |  |
| `--kz-view-switch-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-view-switch-ratio` | `4 / 3` | every picture, in both layouts |
| `--kz-view-switch-radius` | `calc(10px * var(--kz-radius-scale, 1))` |  |
| `--kz-view-switch-list-radius` | `calc(8px * var(--kz-radius-scale, 1))` |  |
| `--kz-view-switch-thumb` | `96px` | the picture's width in the list |
| `--kz-view-switch-zoom` | `1.05` | the picture on hover |

- Attributes: `data-remember`, `data-view` (e.g. `list`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-view-switch {
    --kz-view-switch-fg: #f2f2f0;
    --kz-view-switch-bg: #161616;
    --kz-view-switch-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the switch | `ArrowRight` / `ArrowDown` | Switches to the next layout |
|  | `ArrowLeft` / `ArrowUp` | Switches to the previous layout |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
