# 01: Quick start

Parses a stored rich text and renders it to HTML, Markdown and plain text.

**Shows:** `parseRichText()`, `toHtml()`, `toMarkdown()`, `toText()`.

```bash
npm run build && npm run examples -- 01
```

- Parse once, render as often as you like: the tree is plain data.
- With no options, HTML is fully escaped, links into the site keep only their text and embeds are left out. Examples
  03 and 04 add your resolvers.
- The XML comes from the GraphQL field `RichText.xml`: `{ node(urlAlias: "...") { ... on ng_article { body { xml } } } }`.
