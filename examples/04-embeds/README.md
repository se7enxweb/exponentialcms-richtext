# 04: Embeds

**Shows:** `RenderOptions.renderEmbed`, `EmbedAttributes`, `escapeHtml()`, block and inline embeds.

```bash
npm run build && npm run examples -- 04
```

- An `<embed>` (block) or `<embed-inline>` names an object (`object_id`) or a node (`node_id`), a `view`, an image
  `size` (an alias such as `medium`), an `align`, and any `custom:` attributes (in `raw`).
- Your `renderEmbed(attributes, inline)` returns **HTML**. The package cannot escape it for you: escape every value
  you put in, with `escapeHtml()`. Return `null` (or `undefined`) to leave the embed out.
- Typically you look the object up (a second GraphQL query by the ids you collected from the tree, see example 12)
  and render your image component.
- `toMarkdown` and `toText` leave embeds out.
