# Post Navigation

[![Post Navigation, live on kodza.dev](https://kodza.dev/anim/post-navigation/og.jpg)](https://kodza.dev/components/post-navigation/)

Previous and next post links for the end of an article: on hover or focus the title slides inwards, the thumbnail opens from the outer edge and the arrow steps on. Pure CSS, stacks on narrow screens.

**[Live demo](https://kodza.dev/components/post-navigation/)** · Blog & news · HTML and CSS only · No dependencies

## Files

| File | Size | What it is |
| --- | ---: | --- |
| [`kodza-post-navigation.html`](kodza-post-navigation.html) | 1.6 KB | The markup. Adapt the text and links, paste it where the component goes, as many times as you need. |
| [`kodza-post-navigation.css`](kodza-post-navigation.css) | 12.6 KB | The styles. It only touches `kodza-` classes. The lines at the end with `:not(#_)` are the theme guard: they keep your site's CSS off the component. Keep them. |

Byte for byte what the Copy button on kodza.dev gives you.

## Use it

1. Link the CSS in `<head>`: `<link rel="stylesheet" href="kodza-post-navigation.css">`
2. Paste the HTML where the component goes.

WordPress, Shopify, React: the steps are in the [docs](https://kodza.dev/docs/#wordpress), and on the [component page](https://kodza.dev/components/post-navigation/).

## Or ask your AI

Plug Kodza in once (Claude Code here; ChatGPT, Codex, Cursor and VS Code in the [docs](https://kodza.dev/docs/#install)):

```bash
claude mcp add -t http kodza https://kodza.dev/api/mcp
```

Then say it in your own words, for example:

> Add the Kodza Post Navigation to my page.

Your AI gets these exact files, not its best guess, and where they go.

## Settings

CSS variables, set on `.kodza-post-navigation` itself:

| Variable | Default | |
| --- | --- | --- |
| `--kz-post-navigation-ink` | `var(--kz-color-ink, #0a0a0a)` |  |
| `--kz-post-navigation-muted` | `color-mix(in srgb, var(--kz-post-navigation-ink) 62%, transparent)` |  |
| `--kz-post-navigation-line` | `color-mix(in srgb, var(--kz-post-navigation-ink) 12%, transparent)` |  |
| `--kz-post-navigation-placeholder` | `color-mix(in srgb, var(--kz-post-navigation-ink) 6%, transparent)` |  |
| `--kz-post-navigation-thumb` | `clamp(92px, 11vw, 124px)` | the thumbnail's width |
| `--kz-post-navigation-ratio` | `4 / 3` |  |
| `--kz-post-navigation-gap` | `20px` | between the thumbnail and the words |
| `--kz-post-navigation-pad` | `clamp(4px, 2vw, 24px)` | left and right of each link |
| `--kz-post-navigation-radius` | `calc(10px * var(--kz-radius-scale, 1))` |  |
| `--kz-post-navigation-size` | `calc(clamp(20px, 2.3vw, 26px) * var(--kz-font-display-scale, 1))` | a post's title |
| `--kz-post-navigation-duration` | `calc(0.75s * var(--kz-motion-scale, 1))` |  |
| `--kz-post-navigation-ease` | `cubic-bezier(0.76, 0, 0.24, 1)` |  |
| `--kz-post-navigation-mono` | `var(--kz-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace)` |  |

## Dark mode

The values Kodza uses on a dark background, after the component's CSS:

```css
@media (prefers-color-scheme: dark) {
  .kodza-post-navigation {
    --kz-post-navigation-ink: #f2f2f0;
  }
}
```

A site with its own theme switch puts the same rules under its dark selector instead.

## Images

The images are Kodza house images, free to use in what you ship ([Kodza License](../../LICENSE)). The code loads them from kodza.dev, whose addresses can change: keep your own copy in your project.

---

Part of [Kodza](../../README.md). [Kodza License](../../LICENSE): use it anywhere, client work included. Don't resell it.
