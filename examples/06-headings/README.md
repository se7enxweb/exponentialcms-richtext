# 06: Headings

**Shows:** heading levels from `<section>` nesting, the `level` attribute, `RenderOptions.headingOffset`, anchors.

```bash
npm run build && npm run examples -- 06
```

| Stored | Level |
|---|---|
| `<header>` directly in the root section, or in its first nested section | 1 |
| a `<header>` one section deeper | 2, and so on |
| `<header level="4">` | 4, wherever it is |
| any level below 1 or above 6 | clamped to 1 or 6 |

`headingOffset` is added when rendering HTML and Markdown (the result is clamped to 6 again). Use `1` when the page
template already has an `<h1>`. A heading's `anchor_name` becomes `id` in HTML (Markdown has no ids).
