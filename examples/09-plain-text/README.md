# 09: Plain text

**Shows:** `toText()` for excerpts, meta descriptions and search indexes.

```bash
npm run build && npm run examples -- 09
```

| Tree | Text |
|---|---|
| paragraph, heading | its text, trimmed; a block of its own |
| line break | a newline |
| list item | `- text` or `1. text`, each item a block of its own; nested blocks joined with spaces |
| table row | the cells' text parted by tabs, each row a block of its own |
| literal | as stored |
| custom tag | its content |
| embed, anchor | nothing |

Blocks are parted by an empty line. The text is **not escaped**: it holds `<` and `&` as the editor wrote them.
Escape it before you put it into HTML (`escapeHtml`), or set it as text through your framework.

The server's GraphQL `RichText` also has `text` and `excerpt(length:)`; use those when you do not have the XML.
