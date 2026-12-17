# Team Photo

[![Team Photo, live on kodza.dev](https://kodza.dev/anim/team-photo/og.jpg)](https://kodza.dev/components/team-photo/)

A group picture with its names: point at a person or a name, the rest dims and the whole person lights up, their name beside them. Without a mask, a circle on the face. On a phone, a swipe moves on.

**[Live demo](https://kodza.dev/components/team-photo/)** · Team & about · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-team-photo.html`](kodza-team-photo.html) | 2.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-team-photo.css`](kodza-team-photo.css) | 23.9 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-team-photo.js`](kodza-team-photo.js) | 26.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-team-photo.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-team-photo.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/team-photo/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Team Photo to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-team-photo]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-team-photo-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-team-photo-muted` | `color-mix(in srgb, var(--kz-team-photo-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-team-photo-rule` | `color-mix(in srgb, var(--kz-team-photo-ink) 12%, transparent)` |  |
| `--kz-team-photo-blank` | `color-mix(in srgb, var(--kz-team-photo-ink) 7%, transparent)` | the frame before the picture loads |
| `--kz-team-photo-on-image` | `#ffffff` | the name and the circle, on the picture |
| `--kz-team-photo-veil` | `rgba(10, 10, 10, 0.64)` | the dark around the person |
| `--kz-team-photo-width` | `min(1120px, var(--kz-page-width, 1440px))` |  |
| `--kz-team-photo-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-team-photo-step` | `1.025` | with data-matte: how far the lit person steps forward |
| `--kz-team-photo-phone-ratio` | `1 / 1` | the picture's shape in a narrow column, where it pans |
| `--kz-team-photo-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-team-photo-move` | `calc(0.75s * var(--kz-motion-scale, 1))` | the circle travelling to a face |
| `--kz-team-photo-fade` | `calc(0.5s * var(--kz-motion-scale, 1))` | the dark coming and going |
| `--kz-team-photo-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-team-photo-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-team-photo`, `data-matte` (e.g. `https://kodza.dev/media/kz-team-group-matte.png`), `data-place`, `data-r` (e.g. `7.4`, `6.6`), `data-x` (e.g. `14.6`, `31.1`, `49.6`, `68.5`, `85.3`), `data-y` (e.g. `37.5`, `25.9`, `33`, `29.7`, `38.8`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-team-photo {
    --kz-team-photo-ink: #f2f2f0;
    --kz-team-photo-veil: rgba(0, 0, 0, 0.7);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a name | `ArrowRight` / `ArrowDown` | Next person: they light up and their name shows beside them |
|  | `ArrowLeft` / `ArrowUp` | Previous person |
|  | `Home` / `End` | First or last person |
|  | `Escape` | Lights the whole picture again (not on a phone) |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
