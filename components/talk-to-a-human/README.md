# Talk to a Human

[![Talk to a Human, live on kodza.dev](https://kodza.dev/anim/talk-to-a-human/og.jpg)](https://kodza.dev/components/talk-to-a-human/)

A contact block with a person on it: portrait, role, local time, a status worked out from her hours ("Available now", "Away · back 14:00"), a booking link and an email that copies on a click.

**[Live demo](https://kodza.dev/components/talk-to-a-human/)** · CTA & Newsletter · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-talk-to-a-human.html`](kodza-talk-to-a-human.html) | 1.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-talk-to-a-human.css`](kodza-talk-to-a-human.css) | 27.8 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-talk-to-a-human.js`](kodza-talk-to-a-human.js) | 15.3 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-talk-to-a-human.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-talk-to-a-human.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/talk-to-a-human/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Talk to a Human to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-talk-to-a-human` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-talk-to-a-human-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-talk-to-a-human-bg` | `var(--kz-color-paper, #ffffff)` | the card |
| `--kz-talk-to-a-human-dim` | `color-mix(in srgb, var(--kz-talk-to-a-human-fg) 66%, transparent)` | the text |
| `--kz-talk-to-a-human-muted` | `color-mix(in srgb, var(--kz-talk-to-a-human-fg) 60%, transparent)` | labels |
| `--kz-talk-to-a-human-line` | `color-mix(in srgb, var(--kz-talk-to-a-human-fg) 14%, transparent)` |  |
| `--kz-talk-to-a-human-border` | `color-mix(in srgb, var(--kz-talk-to-a-human-fg) 10%, transparent)` | the card's edge |
| `--kz-talk-to-a-human-tint` | `color-mix(in srgb, var(--kz-talk-to-a-human-fg) 4%, transparent)` | the person's panel |
| `--kz-talk-to-a-human-ink` | `var(--kz-color-accent, var(--kz-talk-to-a-human-fg))` | the booking button |
| `--kz-talk-to-a-human-ink-hover` | `color-mix(in srgb, var(--kz-talk-to-a-human-ink) 86.94%, var(--kz-talk-to-a-human-on-ink))` |  |
| `--kz-talk-to-a-human-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-talk-to-a-human-max` | `1120px` | the card |
| `--kz-talk-to-a-human-pad` | `clamp(24px, 4vw, 52px)` | inside the card |
| `--kz-talk-to-a-human-size` | `clamp(30px, 3.6vw, 48px)` | the title |
| `--kz-talk-to-a-human-side` | `400px` | the person's column |
| `--kz-talk-to-a-human-photo` | `56px` | the portrait's width, 4:5 |
| `--kz-talk-to-a-human-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-talk-to-a-human-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Modifiers: `.kodza-talk-to-a-human--bar`
- Attributes: `data-copy` (e.g. `claire@escale.studio`), `data-hours` (e.g. `mon-thu 09:00-12:30, 14:00-18:30; fri 09:00-13:00`), `data-now`, `data-reply` (e.g. `2 h`), `data-timezone` (e.g. `Europe/Paris`)
- Events: `kodza:copy`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-talk-to-a-human {
    --kz-talk-to-a-human-fg: #f2f2f0;
    --kz-talk-to-a-human-bg: #161616;
    --kz-talk-to-a-human-dim: rgba(242, 242, 240, 0.7);
    --kz-talk-to-a-human-muted: rgba(242, 242, 240, 0.62);
    --kz-talk-to-a-human-line: rgba(255, 255, 255, 0.16);
    --kz-talk-to-a-human-border: rgba(255, 255, 255, 0.12);
    --kz-talk-to-a-human-tint: rgba(255, 255, 255, 0.04);
    --kz-talk-to-a-human-ink: #f2f2f0;
    --kz-talk-to-a-human-ink-hover: #d6d6d4;
    --kz-talk-to-a-human-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the address | `Enter` / `Space` | Copies the address; "Copy" rolls to "Copied", then back |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
