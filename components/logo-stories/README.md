# Logo Stories

[![Logo Stories, live on kodza.dev](https://kodza.dev/anim/logo-stories/og.jpg)](https://kodza.dev/components/logo-stories/)

A wall of client logos that opens. Click one with a plus: the rules slide apart and its cell becomes the client's story, with a quote, a figure, a photo and a link. The other logos make room.

**[Live demo](https://kodza.dev/components/logo-stories/)** · Testimonials & logos · HTML, CSS, JS · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-logo-stories.html`](kodza-logo-stories.html) | 20.5 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-logo-stories.css`](kodza-logo-stories.css) | 19.3 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |
| [`kodza-logo-stories.js`](kodza-logo-stories.js) | 18.6 KB | The script. One copy per page runs every instance. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-logo-stories.css">`
2. Paste the HTML where the component goes.
3. Load the JS once, in `<head>`: `<script src="kodza-logo-stories.js" defer></script>`

Content added after the page has loaded (an AJAX page, a modal, a React view): `document.dispatchEvent(new CustomEvent('kodza:init', { detail: { root } }))` starts the components inside `root`, `kodza:destroy` stops them and puts their markup back.

It takes the whole screen, or reacts to the page scroll: give it a page, not a small box.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/logo-stories/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Logo Stories to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-logo-stories` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-logo-stories-fg` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-logo-stories-on-fg` | `var(--kz-color-page, #f2f2f0)` | text and logo of an open story |
| `--kz-logo-stories-line` | `color-mix(in srgb, var(--kz-logo-stories-fg) 16%, transparent)` |  |
| `--kz-logo-stories-logo` | `26px` | height of a logo |
| `--kz-logo-stories-radius` | `calc(16px * var(--kz-radius-scale, 1))` |  |
| `--kz-logo-stories-pad` | `32px` | space around the text of a story |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-logo-stories {
    --kz-logo-stories-fg: #f2f2f0;
    --kz-logo-stories-on-fg: #0a0a0a;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Keyboard

| Where | Keys | What happens |
| --- | --- | --- |
| On a logo with a story | `Enter` / `Space` | Opens the story, or closes it |
|  | `ArrowRight` / `ArrowDown` | Next story, opened if one already is |
|  | `ArrowLeft` / `ArrowUp` | Previous story, opened if one already is |
| In an open story | `Escape` | Closes the story, back to its logo |

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
