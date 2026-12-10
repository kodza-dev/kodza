# Language Switcher

[![Language Switcher, live on kodza.dev](https://kodza.dev/anim/language-switcher/og.jpg)](https://kodza.dev/components/language-switcher/)

A language switcher for a site header: a pill of codes where the ink slides to the chosen one, or a globe menu that unrolls. Real links with hreflang.

**[Live demo](https://kodza.dev/components/language-switcher/)** · Navigation · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-language-switcher.html`](kodza-language-switcher.html) | 2.0 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-language-switcher.css`](kodza-language-switcher.css) | 18.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-language-switcher.js`](kodza-language-switcher.js) | 15.2 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-language-switcher.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-language-switcher.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/language-switcher/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Language Switcher to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-language-switcher` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-language-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-language-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-language-muted` | `color-mix(in srgb, var(--kz-language-fg) 58%, transparent)` |  |
| `--kz-language-border` | `color-mix(in srgb, var(--kz-language-fg) 10%, transparent)` |  |
| `--kz-language-soft` | `color-mix(in srgb, var(--kz-language-fg) 6%, transparent)` |  |
| `--kz-language-pill` | `var(--kz-color-accent, var(--kz-language-fg))` | the ink under the picked code |
| `--kz-language-on-pill` | `var(--kz-color-on-accent, var(--kz-language-bg))` |  |
| `--kz-language-shadow` | `0 18px 40px -16px rgba(10, 10, 10, 0.3)` |  |
| `--kz-language-width` | `224px` | the menu |
| `--kz-language-duration` | `0.35s` | the menu unrolling |
| `--kz-language-slide` | `0.55s` | the ink moving to another code |
| `--kz-language-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |
| `--kz-language-slide-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-language-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

- Modifiers: `.kodza-language-switcher--menu`
- Events: `kodza:language`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-language-switcher {
    --kz-language-bg: #161616;
    --kz-language-fg: #f2f2f0;
    --kz-language-muted: rgba(242, 242, 240, 0.56);
    --kz-language-border: rgba(255, 255, 255, 0.12);
    --kz-language-soft: rgba(255, 255, 255, 0.08);
    --kz-language-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.8);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the globe button | `ArrowDown` / `Enter` / `Space` | Opens the menu on the first language |
|  | `ArrowUp` | Opens the menu on the last language |
| In the menu | `ArrowDown` / `ArrowUp` | Moves to the next or previous language, round the ends |
|  | `Home` / `End` | Goes to the first or last language |
|  | `Enter` / `Space` | Picks the language: the menu closes and the code rolls |
|  | `Escape` | Closes the menu and gives the focus back to the button |
|  | `Tab` | Closes the menu and moves on |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
