# Project Facts

[![Project Facts, live on kodza.dev](https://kodza.dev/anim/project-facts/og.jpg)](https://kodza.dev/components/project-facts/)

A project's fact sheet: a small label on the left, the facts on hairlines on the right, the term in mono and its value beside it, a list of values for the team.

**[Live demo](https://kodza.dev/components/project-facts/)** · Content sections · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-project-facts.html`](kodza-project-facts.html) | 2.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-project-facts.css`](kodza-project-facts.css) | 12.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-project-facts.js`](kodza-project-facts.js) | 9.5 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-project-facts.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-project-facts.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/project-facts/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Project Facts to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-project-facts` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-project-facts-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-project-facts-dim` | `color-mix(in srgb, var(--kz-project-facts-ink) clamp(0%, var(--kz-text-muted, 62%) + 4%, 100%), transparent)` |  |
| `--kz-project-facts-faint` | `color-mix(in srgb, var(--kz-project-facts-ink) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-project-facts-rule` | `color-mix(in srgb, var(--kz-project-facts-ink) 16%, transparent)` | the hairlines |
| `--kz-project-facts-bg` | `transparent` |  |
| `--kz-project-facts-width` | `var(--kz-page-width, 1440px)` | the content column, the same as the other sections |
| `--kz-project-facts-gutter` | `var(--kz-page-gutter, clamp(16px, 4vw, 40px))` | the space kept at the screen edges |
| `--kz-project-facts-pad` | `clamp(56px, 7vw, 112px)` | above and below |
| `--kz-project-facts-gap` | `clamp(32px, 5vw, 80px)` | between the label and the facts |
| `--kz-project-facts-head-span` | `4fr` | the label's share of the width… |
| `--kz-project-facts-list-span` | `8fr` | …and the facts' |
| `--kz-project-facts-term-span` | `1fr` | the term's share of a row… |
| `--kz-project-facts-text-span` | `2fr` | …and the value's |
| `--kz-project-facts-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-project-facts {
    --kz-project-facts-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
