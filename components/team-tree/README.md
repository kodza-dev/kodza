# Team Tree

[![Team Tree, live on kodza.dev](https://kodza.dev/anim/team-tree/og.jpg)](https://kodza.dev/components/team-tree/)

An org chart drawn in SVG under the lead: pick a team and the old branch drains back while the new line runs from the lead to each person, who opens where it touches them. Stacks under a spine on phones.

**[Live demo](https://kodza.dev/components/team-tree/)** · Team & about · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-team-tree.html`](kodza-team-tree.html) | 3.4 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-team-tree.css`](kodza-team-tree.css) | 17.4 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-team-tree.js`](kodza-team-tree.js) | 24.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-team-tree.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-team-tree.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/team-tree/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Team Tree to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-team-tree` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-team-tree-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-team-tree-muted` | `color-mix(in srgb, var(--kz-team-tree-ink) var(--kz-text-muted, 62%), transparent)` |  |
| `--kz-team-tree-line` | `color-mix(in srgb, var(--kz-team-tree-ink) 18%, transparent)` |  |
| `--kz-team-tree-border` | `color-mix(in srgb, var(--kz-team-tree-ink) 14%, transparent)` |  |
| `--kz-team-tree-blank` | `color-mix(in srgb, var(--kz-team-tree-ink) 6%, transparent)` |  |
| `--kz-team-tree-pill` | `var(--kz-color-accent, var(--kz-team-tree-ink))` |  |
| `--kz-team-tree-on-pill` | `var(--kz-color-on-accent, var(--kz-color-paper, #fff))` |  |
| `--kz-team-tree-width` | `880px` |  |
| `--kz-team-tree-face` | `56px` |  |
| `--kz-team-tree-lead-face` | `72px` |  |
| `--kz-team-tree-stroke` | `1.5px` |  |
| `--kz-team-tree-elbow` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-team-tree-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-team-tree-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-team-tree {
    --kz-team-tree-ink: #f2f2f0;
    --kz-team-tree-on-pill: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| Team buttons | `ArrowRight` / `ArrowDown` | Shows the next team (wraps around) |
|  | `ArrowLeft` / `ArrowUp` | Shows the previous team (wraps around) |
|  | `Home` | Shows the first team |
|  | `End` | Shows the last team |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
