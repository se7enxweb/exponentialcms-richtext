# 11: The XML reader

**Shows:** `parseXml()`, `XmlElement`, `XmlText`, `XmlNode`, `decodeEntities()`, `XmlParseError`.

```bash
npm run build && npm run examples -- 11
```

`parseRichText` uses this reader; it is exported for tools that need the raw elements (a migration, a validator,
an attribute the tree does not model). It reads exactly what Exponential stores and nothing more:

| Read | Skipped | Refused (`XmlParseError`) |
|---|---|---|
| elements, attributes in `'` or `"`, text, `&amp; &lt; &gt; &quot; &apos;`, `&#n;`, `&#xh;`, CDATA (as text) | comments, `<?xml ...?>` and other processing instructions | `<!DOCTYPE>` and every other `<!` declaration, unclosed or mismatched tags, unquoted or valueless attributes, unclosed comments/CDATA/PIs, nesting over `MAX_DEPTH` (256), zero or several root elements |

Unknown named entities (`&nbsp;`) are left as written, never expanded.
