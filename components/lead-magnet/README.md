# Lead Magnet

[![Lead Magnet, live on kodza.dev](https://kodza.dev/anim/lead-magnet/og.jpg)](https://kodza.dev/components/lead-magnet/)

An email-gated download card: the document cover (its first page, in type alone or a picture), what it contains in three points, and an email field whose button turns into the download link once sent.

**[Live demo](https://kodza.dev/components/lead-magnet/)** · CTA & Newsletter · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-lead-magnet.html`](kodza-lead-magnet.html) | 4.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-lead-magnet.css`](kodza-lead-magnet.css) | 44.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-lead-magnet.js`](kodza-lead-magnet.js) | 13.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-lead-magnet.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-lead-magnet.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/lead-magnet/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Lead Magnet to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-lead-magnet` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-lead-magnet-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-lead-magnet-bg` | `var(--kz-color-paper, #ffffff)` | the card, the sheet and the field |
| `--kz-lead-magnet-dim` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 66%, transparent)` | the text |
| `--kz-lead-magnet-muted` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 60%, transparent)` | labels, the hint |
| `--kz-lead-magnet-line` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 14%, transparent)` |  |
| `--kz-lead-magnet-line-hover` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 30%, transparent)` |  |
| `--kz-lead-magnet-border` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 10%, transparent)` | the card's edge, the sheet's |
| `--kz-lead-magnet-shadow` | `0 1px 2px rgba(10, 10, 10, 0.06), 0 22px 40px -18px rgba(10, 10, 10, 0.32)` | under the sheet |
| `--kz-lead-magnet-focus` | `var(--kz-lead-magnet-fg)` |  |
| `--kz-lead-magnet-halo` | `color-mix(in srgb, var(--kz-lead-magnet-fg) 4%, transparent)` |  |
| `--kz-lead-magnet-error` | `var(--kz-color-error, var(--kz-lead-magnet-fg))` | monochrome by default: an icon and a message, never colour alone |
| `--kz-lead-magnet-ink` | `var(--kz-color-accent, var(--kz-lead-magnet-fg))` | the button, and the download |
| `--kz-lead-magnet-ink-hover` | `color-mix(in srgb, var(--kz-lead-magnet-ink) 86.94%, var(--kz-lead-magnet-on-ink))` |  |
| `--kz-lead-magnet-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-lead-magnet-on-image` | `#ffffff` | the title on a --photo cover, whatever the theme |
| `--kz-lead-magnet-veil` | `rgba(10, 10, 10, 0.72)` | under that title |
| `--kz-lead-magnet-max` | `980px` | the card |
| `--kz-lead-magnet-pad` | `clamp(24px, 4vw, 52px)` | inside the card |
| `--kz-lead-magnet-cover` | `260px` | the cover's column, side by side |
| `--kz-lead-magnet-size` | `clamp(28px, 3.2vw, 40px)` | the title |
| `--kz-lead-magnet-field` | `var(--kz-field-width, 440px)` |  |
| `--kz-lead-magnet-height` | `56px` |  |
| `--kz-lead-magnet-button` | `44px` | the button's height, inside the pill |
| `--kz-lead-magnet-inset` | `22px` | from the pill's edge to the text |
| `--kz-lead-magnet-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-lead-magnet-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-lead-magnet-swap` | `cubic-bezier(0.65, 0, 0.35, 1)` | the button leaving, the download arriving |

- Modifiers: `.kodza-lead-magnet--photo`, `.kodza-lead-magnet--type`
- Attributes: `data-error` (e.g. `Enter a real email address.`), `data-fail`, `data-failed`, `data-state` (e.g. `done`, `sending`)
- Events: `kodza:subscribe`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-lead-magnet {
    --kz-lead-magnet-fg: #f2f2f0;
    --kz-lead-magnet-bg: #161616;
    --kz-lead-magnet-dim: rgba(242, 242, 240, 0.7);
    --kz-lead-magnet-muted: rgba(242, 242, 240, 0.62);
    --kz-lead-magnet-line: rgba(255, 255, 255, 0.14);
    --kz-lead-magnet-line-hover: rgba(255, 255, 255, 0.3);
    --kz-lead-magnet-border: rgba(255, 255, 255, 0.12);
    --kz-lead-magnet-shadow: 0 1px 2px rgba(0, 0, 0, 0.4), 0 22px 40px -18px rgba(0, 0, 0, 0.8);
    --kz-lead-magnet-focus: #f2f2f0;
    --kz-lead-magnet-halo: rgba(255, 255, 255, 0.06);
    --kz-lead-magnet-error: #f2f2f0;
    --kz-lead-magnet-ink: #f2f2f0;
    --kz-lead-magnet-ink-hover: #d6d6d4;
    --kz-lead-magnet-on-ink: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the field | `Enter` | Sends the address, or says what is wrong with it |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
