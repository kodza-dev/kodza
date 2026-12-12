# Plan Finder

[![Plan Finder, live on kodza.dev](https://kodza.dev/anim/plan-finder/og.jpg)](https://kodza.dev/components/plan-finder/)

A short quiz that recommends a plan: one question at a time on real radio buttons, points declared per answer in the markup, then the winning plan with the answers that led to it and a runner-up.

**[Live demo](https://kodza.dev/components/plan-finder/)** · Forms · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-plan-finder.html`](kodza-plan-finder.html) | 8.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-plan-finder.css`](kodza-plan-finder.css) | 36.2 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-plan-finder.js`](kodza-plan-finder.js) | 15.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-plan-finder.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-plan-finder.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/plan-finder/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Plan Finder to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-plan-finder]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-plan-finder-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-plan-finder-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-plan-finder-muted` | `color-mix(in srgb, var(--kz-plan-finder-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-plan-finder-border` | `color-mix(in srgb, var(--kz-plan-finder-fg) 10%, transparent)` |  |
| `--kz-plan-finder-border-hover` | `color-mix(in srgb, var(--kz-plan-finder-fg) 28%, transparent)` |  |
| `--kz-plan-finder-ink` | `var(--kz-color-accent, var(--kz-plan-finder-fg))` | the result card, the progress, the picked border |
| `--kz-plan-finder-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-plan-finder-width` | `820px` |  |
| `--kz-plan-finder-padding` | `clamp(20px, 3.5vw, 32px)` |  |

- Attributes: `data-kodza-plan-finder`, `data-plan` (e.g. `solo`, `studio`, `team`), `data-points` (e.g. `solo:4 studio:1`, `studio:4 solo:1 team:1`, `team:4 studio:1`, `solo:1`, `studio:1 team:1`, `studio:4 team:2`), `data-reason` (e.g. `just me`, `a small team`, `a big team`, `nobody codes`, `you code`, `an agency builds`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-plan-finder {
    --kz-plan-finder-bg: #161616;
    --kz-plan-finder-fg: #f2f2f0;
    --kz-plan-finder-muted: rgba(242, 242, 240, 0.62);
    --kz-plan-finder-border: rgba(255, 255, 255, 0.12);
    --kz-plan-finder-border-hover: rgba(255, 255, 255, 0.3);
    --kz-plan-finder-ink: #f2f2f0;
    --kz-plan-finder-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On an answer | `ArrowRight` / `ArrowDown` | Picks the next answer, without moving on |
|  | `ArrowLeft` / `ArrowUp` | Picks the previous answer, without moving on |
|  | `Enter` / `Space` | Keeps the answer, goes to the next question or the plan |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
