# Phone Fan

[![Phone Fan, live on kodza.dev](https://kodza.dev/anim/phone-fan/og.jpg)](https://kodza.dev/components/phone-fan/)

A gallery of app screens fanned out in WebGL: the phone in front faces you, the others turn towards it. Drag, flick, click or use the arrows; the front phone's caption rolls in under the stage, and it loops.

**[Live demo](https://kodza.dev/components/phone-fan/)** · 3D & WebGL · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-phone-fan.html`](kodza-phone-fan.html) | 5.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-phone-fan.css`](kodza-phone-fan.css) | 20.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-phone-fan.js`](kodza-phone-fan.js) | 40.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-phone-fan.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-phone-fan.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/phone-fan/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Phone Fan to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-phone-fan]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-phone-fan-bg` | `var(--kz-color-page, #f2f2f0)` | the paper |
| `--kz-phone-fan-ink` | `var(--kz-color-ink, #0a0a0a)` | the text, the bar and the arrows |
| `--kz-phone-fan-muted` | `color-mix(in srgb, var(--kz-phone-fan-ink) 62%, transparent)` |  |
| `--kz-phone-fan-rule` | `color-mix(in srgb, var(--kz-phone-fan-ink) 14%, transparent)` |  |
| `--kz-phone-fan-body` | `#1d1d1c` | the shells and their metal edge |
| `--kz-phone-fan-shine` | `1` | reflections on the metal and the glass, 0 to 1 |
| `--kz-phone-fan-stage` | `clamp(440px, 46vw, 660px)` | the stage's height: the front phone fills most of it |
| `--kz-phone-fan-flat` | `220px` | a phone's width in the flat row, without WebGL |
| `--kz-phone-fan-width` | `var(--kz-page-width, 1440px)` |  |
| `--kz-phone-fan-side` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` |  |

- Attributes: `data-kodza-phone-fan`, `data-step` (e.g. `-1`, `1`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-phone-fan {
    --kz-phone-fan-bg: #0a0a0a;
    --kz-phone-fan-ink: #f2f2f0;
    --kz-phone-fan-muted: rgba(242, 242, 240, 0.62);
    --kz-phone-fan-body: #3a3a38;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the stage | `ArrowLeft` / `ArrowRight` | Previous or next phone to the front, round and round |
|  | `Home` / `End` | First or last phone |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
