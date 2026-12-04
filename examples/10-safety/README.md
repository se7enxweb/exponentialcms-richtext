# 10: Safety

**Shows:** `escapeHtml()`, `safeHref()`, `MAX_DEPTH`, `XmlParseError`, and what the renderers do with hostile input.

```bash
npm run build && npm run examples -- 10
```

What the package guarantees for `toHtml` without custom renderers: every text node and attribute value is escaped;
the only elements written are `p`, `h1`-`h6`, `strong`, `em`, `a`, `br`, `ul`, `ol`, `li`, `table`, `caption`,
`tbody`, `tr`, `th`, `td`, `pre`, `div`/`span` with `data-custom`; the only attributes are `href`, `target`, `rel`,
`title`, `id`, `class` (`text-left|right|center|justify` only), `colspan`, `rowspan`, `data-custom`. What
`renderEmbed` and `renderCustom` return is yours to escape. See [docs/security.md](../../docs/security.md).
