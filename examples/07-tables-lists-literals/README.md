# 07: Tables, lists, literals and lines

**Shows:** the `list`, `table` (with `TableCell`), `literal` blocks and `break` inlines, and their HTML.

```bash
npm run build && npm run examples -- 07
```

- In the stored XML, lists, tables and literals sit inside a `<paragraph>`; the tree lifts them out as blocks, in
  order, and keeps the paragraph's text before and after them as paragraphs of their own.
- A list item is a list of blocks, so items hold paragraphs and nested lists.
- A table cell is a list of blocks too. `<th>` cells have `header: true`; `colspan`/`rowspan` are written only when
  greater than 1; `custom:caption` becomes `<caption>`. HTML tables get one `<tbody>` (no `<thead>`).
- A literal's text is kept exactly (whitespace and all) and escaped inside `<pre>`.
- `<line>` elements become `<br />` between lines.
