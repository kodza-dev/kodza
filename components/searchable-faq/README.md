# Searchable FAQ

[![Searchable FAQ, live on kodza.dev](https://kodza.dev/anim/searchable-faq/og.jpg)](https://kodza.dev/components/searchable-faq/)

A FAQ with a search field: questions filter as you type, matches are highlighted, topics with live counts, a contact fallback when nothing matches, deep links to a question and FAQPage structured data.

**[Live demo](https://kodza.dev/components/searchable-faq/)** · FAQ · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-searchable-faq.html`](kodza-searchable-faq.html) | 7.1 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-searchable-faq.css`](kodza-searchable-faq.css) | 34.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-searchable-faq.js`](kodza-searchable-faq.js) | 23.0 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-searchable-faq.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-searchable-faq.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/searchable-faq/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Searchable FAQ to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `[data-kodza-searchable-faq]` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-searchable-faq-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-searchable-faq-muted` | `color-mix(in srgb, var(--kz-searchable-faq-ink) var(--kz-text-muted, 62%), transparent)` | answers, label, counters |
| `--kz-searchable-faq-line` | `color-mix(in srgb, var(--kz-searchable-faq-ink) 12%, transparent)` | hairlines, the field's border |
| `--kz-searchable-faq-soft` | `color-mix(in srgb, var(--kz-searchable-faq-ink) 6%, transparent)` | hover backgrounds |
| `--kz-searchable-faq-halo` | `color-mix(in srgb, var(--kz-searchable-faq-ink) 10%, transparent)` | the ring of the focused field |
| `--kz-searchable-faq-mark` | `color-mix(in srgb, var(--kz-searchable-faq-ink) 14%, transparent)` | the words found |
| `--kz-searchable-faq-field` | `var(--kz-color-paper, #ffffff)` | the search field's surface |
| `--kz-searchable-faq-pill` | `var(--kz-color-accent, var(--kz-searchable-faq-ink))` | the pill of the chosen topic |
| `--kz-searchable-faq-on-pill` | `var(--kz-color-on-accent, var(--kz-color-paper, #ffffff))` | its text |
| `--kz-searchable-faq-width` | `820px` |  |
| `--kz-searchable-faq-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |
| `--kz-searchable-faq-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |  |

- Attributes: `data-kodza-searchable-faq`, `data-schema`, `data-slug` (e.g. `delivery-time`, `outside-europe`, `change-address`, `free-shipping`, `how-to-return`, `refund-time`), `data-topic` (e.g. `Shipping`, `Returns`, `Payment`)

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-searchable-faq {
    --kz-searchable-faq-ink: #f2f2f0;
    --kz-searchable-faq-muted: rgba(242, 242, 240, 0.62);
    --kz-searchable-faq-line: rgba(255, 255, 255, 0.14);
    --kz-searchable-faq-soft: rgba(255, 255, 255, 0.08);
    --kz-searchable-faq-halo: rgba(255, 255, 255, 0.12);
    --kz-searchable-faq-mark: rgba(255, 255, 255, 0.18);
    --kz-searchable-faq-field: #161616;
    --kz-searchable-faq-pill: #f2f2f0;
    --kz-searchable-faq-on-pill: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| In the search field | `Escape` | Clears the search |
| On a topic | `ArrowLeft` / `ArrowRight` | Moves to the previous or next topic and shows it |
|  | `Home` / `End` | Moves to the first or last topic |
| On a question | `Enter` / `Space` | Opens or closes the answer |

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
