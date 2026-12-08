# Sign-in Card

[![Sign-in Card, live on kodza.dev](https://kodza.dev/anim/sign-in-card/og.jpg)](https://kodza.dev/components/sign-in-card/)

One card for signing in, creating an account or getting a link by email: the pill slides, rows fold away, words roll, and the card answers in place without moving the page.

**[Live demo](https://kodza.dev/components/sign-in-card/)** · Forms · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-sign-in-card.html`](kodza-sign-in-card.html) | 2.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-sign-in-card.css`](kodza-sign-in-card.css) | 30.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-sign-in-card.js`](kodza-sign-in-card.js) | 17.4 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-sign-in-card.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-sign-in-card.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/sign-in-card/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Sign-in Card to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-sign-in` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-sign-in-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-sign-in-card` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-sign-in-field` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-sign-in-muted` | `color-mix(in srgb, var(--kz-sign-in-ink) 60%, transparent)` |  |
| `--kz-sign-in-line` | `color-mix(in srgb, var(--kz-sign-in-ink) 10%, transparent)` |  |
| `--kz-sign-in-edge` | `color-mix(in srgb, var(--kz-sign-in-ink) 18%, transparent)` |  |
| `--kz-sign-in-edge-hover` | `color-mix(in srgb, var(--kz-sign-in-ink) 32%, transparent)` |  |
| `--kz-sign-in-soft` | `color-mix(in srgb, var(--kz-sign-in-ink) 10%, transparent)` |  |
| `--kz-sign-in-button` | `var(--kz-color-accent, var(--kz-sign-in-ink))` |  |
| `--kz-sign-in-on-button` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` |  |
| `--kz-sign-in-pill` | `var(--kz-sign-in-ink)` |  |
| `--kz-sign-in-on-pill` | `var(--kz-sign-in-card)` |  |
| `--kz-sign-in-error` | `var(--kz-color-error, var(--kz-sign-in-ink))` |  |
| `--kz-sign-in-width` | `var(--kz-field-width, 420px)` |  |
| `--kz-sign-in-pad` | `clamp(20px, 3vw, 28px)` |  |
| `--kz-sign-in-height` | `56px` |  |
| `--kz-sign-in-align` | `center` |  |
| `--kz-sign-in-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-sign-in-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-mode` (e.g. `in`, `up`), `data-row` (e.g. `name`, `password`)
- Events: `kodza:submit`, bubbling from the root

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-sign-in {
    --kz-sign-in-ink: #f2f2f0;
    --kz-sign-in-card: #161616;
    --kz-sign-in-field: #0f0f0f;
    --kz-sign-in-muted: rgba(242, 242, 240, 0.62);
    --kz-sign-in-line: rgba(255, 255, 255, 0.12);
    --kz-sign-in-edge: rgba(255, 255, 255, 0.18);
    --kz-sign-in-edge-hover: rgba(255, 255, 255, 0.34);
    --kz-sign-in-soft: rgba(255, 255, 255, 0.1);
    --kz-sign-in-button: #f2f2f0;
    --kz-sign-in-on-button: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On the tabs | `Enter` / `Space` | Switches between Sign in and Create account |
| In a field | `Enter` | Checks the email, then sends; a wrong one says why |
| On Show | `Enter` / `Space` | Shows or hides the password |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
