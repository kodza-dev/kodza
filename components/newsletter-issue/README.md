# Newsletter Issue

[![Newsletter Issue, live on kodza.dev](https://kodza.dev/anim/newsletter-issue/og.jpg)](https://kodza.dev/components/newsletter-issue/)

A newsletter signup card that states the schedule, the next issue date, the reading time and the tracking policy, links the latest issue, and swaps the email field for a confirmation once sent.

**[Live demo](https://kodza.dev/components/newsletter-issue/)** · CTA & Newsletter · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-newsletter-issue.html`](kodza-newsletter-issue.html) | 3.3 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-newsletter-issue.css`](kodza-newsletter-issue.css) | 41.7 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-newsletter-issue.js`](kodza-newsletter-issue.js) | 14.1 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-newsletter-issue.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-newsletter-issue.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/newsletter-issue/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Newsletter Issue to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-newsletter-issue` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-newsletter-issue-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-newsletter-issue-bg` | `var(--kz-color-paper, #ffffff)` | the card, and the field |
| `--kz-newsletter-issue-dim` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 66%, transparent)` | the text |
| `--kz-newsletter-issue-muted` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 60%, transparent)` | labels, the hint |
| `--kz-newsletter-issue-line` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 14%, transparent)` |  |
| `--kz-newsletter-issue-line-hover` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 30%, transparent)` |  |
| `--kz-newsletter-issue-border` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 10%, transparent)` | the card's edge |
| `--kz-newsletter-issue-tint` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 4%, transparent)` | the latest issue |
| `--kz-newsletter-issue-tint-hover` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 7%, transparent)` |  |
| `--kz-newsletter-issue-focus` | `var(--kz-newsletter-issue-fg)` |  |
| `--kz-newsletter-issue-halo` | `color-mix(in srgb, var(--kz-newsletter-issue-fg) 4%, transparent)` |  |
| `--kz-newsletter-issue-error` | `var(--kz-color-error, var(--kz-newsletter-issue-fg))` | monochrome by default: an icon and a message, never colour alone |
| `--kz-newsletter-issue-ink` | `var(--kz-color-accent, var(--kz-newsletter-issue-fg))` | the button and the tick |
| `--kz-newsletter-issue-ink-hover` | `color-mix(in srgb, var(--kz-newsletter-issue-ink) 86.94%, var(--kz-newsletter-issue-on-ink))` |  |
| `--kz-newsletter-issue-on-ink` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-newsletter-issue-max` | `1120px` | the card |
| `--kz-newsletter-issue-pad` | `clamp(24px, 4vw, 52px)` | inside the card |
| `--kz-newsletter-issue-size` | `clamp(30px, 3.6vw, 48px)` | the title |
| `--kz-newsletter-issue-field` | `var(--kz-field-width, 440px)` | the right column, and the field |
| `--kz-newsletter-issue-height` | `56px` |  |
| `--kz-newsletter-issue-button` | `44px` | the button's height, inside the pill |
| `--kz-newsletter-issue-inset` | `22px` | from the pill's edge to the text |
| `--kz-newsletter-issue-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-newsletter-issue-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-newsletter-issue-swap` | `cubic-bezier(0.65, 0, 0.35, 1)` | the pill leaving, the thanks arriving |

- Attributes: `data-error` (e.g. `Enter a real email address.`), `data-fail`, `data-failed`, `data-locale`, `data-now`, `data-schedule` (e.g. `1 mon`), `data-state` (e.g. `sending`, `done`)
- Events: `kodza:subscribe`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-newsletter-issue {
    --kz-newsletter-issue-fg: #f2f2f0;
    --kz-newsletter-issue-bg: #161616;
    --kz-newsletter-issue-dim: rgba(242, 242, 240, 0.7);
    --kz-newsletter-issue-muted: rgba(242, 242, 240, 0.62);
    --kz-newsletter-issue-line: rgba(255, 255, 255, 0.14);
    --kz-newsletter-issue-line-hover: rgba(255, 255, 255, 0.3);
    --kz-newsletter-issue-border: rgba(255, 255, 255, 0.12);
    --kz-newsletter-issue-tint: rgba(255, 255, 255, 0.05);
    --kz-newsletter-issue-tint-hover: rgba(255, 255, 255, 0.08);
    --kz-newsletter-issue-focus: #f2f2f0;
    --kz-newsletter-issue-halo: rgba(255, 255, 255, 0.06);
    --kz-newsletter-issue-error: #f2f2f0;
    --kz-newsletter-issue-ink: #f2f2f0;
    --kz-newsletter-issue-ink-hover: #d6d6d4;
    --kz-newsletter-issue-on-ink: #0a0a0a;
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
