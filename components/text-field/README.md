# Text Field

[![Text Field, live on kodza.dev](https://kodza.dev/anim/text-field/og.jpg)](https://kodza.dev/components/text-field/)

A text field whose label folds up as you type. A button clears it, a check draws itself once it is valid, and the hint gives way to the error.

**[Live demo](https://kodza.dev/components/text-field/)** · Forms · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-text-field.html`](kodza-text-field.html) | 1.9 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-text-field.css`](kodza-text-field.css) | 18.1 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-text-field.js`](kodza-text-field.js) | 5.9 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-text-field.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-text-field.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/text-field/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Restyle my contact form fields with Kodza Text Field.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-field` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-field-bg` | `var(--kz-color-paper, #ffffff)` |  |
| `--kz-field-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-field-muted` | `color-mix(in srgb, var(--kz-field-fg) clamp(0%, var(--kz-text-muted, 62%) - 2%, 100%), transparent)` |  |
| `--kz-field-line` | `color-mix(in srgb, var(--kz-field-fg) 14%, transparent)` |  |
| `--kz-field-line-hover` | `color-mix(in srgb, var(--kz-field-fg) 30%, transparent)` |  |
| `--kz-field-focus` | `var(--kz-field-fg)` |  |
| `--kz-field-error` | `var(--kz-color-error, var(--kz-field-fg))` |  |
| `--kz-field-disabled` | `color-mix(in srgb, var(--kz-field-fg) 4%, transparent)` |  |
| `--kz-field-height` | `56px` |  |
| `--kz-field-radius` | `calc(12px * var(--kz-radius-scale, 1))` |  |
| `--kz-field-clear-radius` | `50%` | the clear button: 0 squares it |
| `--kz-field-pad` | `16px` |  |
| `--kz-field-duration` | `0.4s` | its longest move (the hint giving way to the error); the label folds up in 7/8 of it. 0s = no motion |
| `--kz-field-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-error` (e.g. `That does not look like an email.`, `Lowercase letters, digits and dashes only.`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-field {
    --kz-field-bg: #161616;
    --kz-field-fg: #f2f2f0;
    --kz-field-muted: rgba(242, 242, 240, 0.62);
    --kz-field-line: rgba(255, 255, 255, 0.14);
    --kz-field-line-hover: rgba(255, 255, 255, 0.3);
    --kz-field-focus: #f2f2f0;
    --kz-field-error: #f2f2f0;
    --kz-field-disabled: rgba(255, 255, 255, 0.06);
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
