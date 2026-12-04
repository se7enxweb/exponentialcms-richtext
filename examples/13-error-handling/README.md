# 13: Error handling

**Shows:** `XmlParseError` from `parseRichText`, and a fallback to the server's `RichText.html`.

```bash
npm run build && npm run examples -- 13
```

`parseRichText` throws only `XmlParseError`, and only for text the XML reader does not accept (the server always
stores well-formed XML, so in practice: text from another source, a truncated value, a hostile input). The renderers
never throw for any tree that `parseRichText` made; your `resolveLink`, `renderEmbed` and `renderCustom` may, and
their errors pass through. Ask for `{ xml html }` together when a fallback matters.
