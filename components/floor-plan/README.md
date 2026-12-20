# Floor Plan

[![Floor Plan, live on kodza.dev](https://kodza.dev/anim/floor-plan/og.jpg)](https://kodza.dev/components/floor-plan/)

A floor plan you browse room by room. Point at a room: it inks in, and its photo grows out of the room's own outline before flying into the frame beside the plan, while the caption rolls to its name and size.

**[Live demo](https://kodza.dev/components/floor-plan/)** · Media · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-floor-plan.html`](kodza-floor-plan.html) | 5.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-floor-plan.css`](kodza-floor-plan.css) | 14.0 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-floor-plan.js`](kodza-floor-plan.js) | 13.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-floor-plan.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-floor-plan.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/floor-plan/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Floor Plan to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-floor-plan]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-floor-plan-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-floor-plan-on-ink` | `var(--kz-color-page, #f2f2f0)` |  |
| `--kz-floor-plan-hover` | `color-mix(in srgb, var(--kz-floor-plan-ink) 6%, transparent)` |  |
| `--kz-floor-plan-muted` | `color-mix(in srgb, var(--kz-floor-plan-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-floor-plan-tint` | `color-mix(in srgb, var(--kz-floor-plan-ink) 6%, transparent)` |  |
| `--kz-floor-plan-columns` | `minmax(0, 7fr) minmax(0, 5fr)` |  |
| `--kz-floor-plan-gap` | `clamp(24px, 4vw, 48px)` |  |
| `--kz-floor-plan-ratio` | `4 / 5` |  |
| `--kz-floor-plan-ratio-narrow` | `4 / 3` |  |
| `--kz-floor-plan-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-floor-plan-wall` | `6` |  |
| `--kz-floor-plan-partition` | `2.5` |  |
| `--kz-floor-plan-line` | `1.25` |  |
| `--kz-floor-plan-name-size` | `12px` |  |
| `--kz-floor-plan-name-size-narrow` | `20px` |  |
| `--kz-floor-plan-duration` | `0.25s` |  |
| `--kz-floor-plan-roll` | `0.55s` |  |
| `--kz-floor-plan-ease` | `cubic-bezier(0.65, 0, 0.35, 1)` |  |
| `--kz-floor-plan-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)` |  |

- Attributes: `data-alt` (e.g. `A furnished room in three tones: a shell chair, a dome lamp, a round pouf and a low sofa.`, `A concrete stair climbing the wall up to the window, low evening sun, its zigzag shadow on the wall.`, `A garden at noon: one tree in front of a high concrete wall, its shadow on the wall.`, `A bright concrete room, sun on the floor, one wooden chair in the light.`, `A white table set with two glasses, facing a misty sea.`, `A dark room at night, a pendant lamp over a table and a chair, the window showing the façade in morning sun.`), `data-area` (e.g. `13 m²`, `5 m²`, `19 m²`, `17 m²`, `18 m²`), `data-kodza-floor-plan`, `data-name` (e.g. `Den`, `Hall`, `Patio`, `Living`, `Terrace`, `Dining`), `data-note` (e.g. `North light, no excuses`, `Stairs from the street`, `One tree, kept on purpose`, `One chair. It's a choice.`, `Sea view, wind included`, `Table for six. Lamp for one.`), `data-src` (e.g. `https://kodza.dev/media/kz-room-1400.webp`, `https://kodza.dev/media/iz-stair.webp`, `https://kodza.dev/media/iz-court.webp`, `https://kodza.dev/media/iz-hall.webp`, `https://kodza.dev/media/kz-table-1400.webp`, `https://kodza.dev/media/iz-night.webp`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-floor-plan {
    --kz-floor-plan-ink: #f2f2f0;
    --kz-floor-plan-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the plan | `ArrowRight` / `ArrowDown` | Picks the next room |
|  | `ArrowLeft` / `ArrowUp` | Picks the previous room |
|  | `Home` / `End` | Picks the first room, or the last |
|  | `Enter` / `Space` | Picks the room in focus |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
