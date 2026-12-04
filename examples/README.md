# Examples

**What this is.** Runnable programs, one topic each, covering every public export of `@exponentialcms/richtext`.
Each renders the sample stored documents of [`_samples/documents.ts`](_samples/documents.ts), asserts its output,
and runs in CI. **When to use it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

Run one by its number: `npm run examples -- 03`. To see the output, run a compiled example directly after a run:
`node build-examples/03-links/main.js`.

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `parseRichText`, `toHtml`, `toMarkdown`, `toText` |
| 02 | [walking-the-tree](02-walking-the-tree/) | `RichTextDocument`, `Block`, `Inline`, `TableCell`, your own walk |
| 03 | [links](03-links/) | `resolveLink`, `LinkAttributes`, anchors, targets, unsafe links |
| 04 | [embeds](04-embeds/) | `renderEmbed`, `EmbedAttributes`, `escapeHtml` |
| 05 | [custom-tags](05-custom-tags/) | `renderCustom`, block and inline custom tags, unknown elements |
| 06 | [headings](06-headings/) | levels from sections, `level`, `headingOffset`, anchors |
| 07 | [tables-lists-literals](07-tables-lists-literals/) | lists, tables, literals, line breaks |
| 08 | [markdown](08-markdown/) | `toMarkdown`: lists, tables, fences, escaping |
| 09 | [plain-text](09-plain-text/) | `toText`, excerpts |
| 10 | [safety](10-safety/) | `safeHref`, `escapeHtml`, `MAX_DEPTH`, hostile input |
| 11 | [xml-reader](11-xml-reader/) | `parseXml`, `XmlElement`, `XmlText`, `XmlNode`, `decodeEntities`, `XmlParseError` |
| 12 | [graphql-answer](12-graphql-answer/) | from a GraphQL answer to a page; collecting embeds |
| 13 | [error-handling](13-error-handling/) | fallbacks on `XmlParseError` |

`RenderOptions` is used in 03 to 06 and 13.

## Using your own texts

Replace the samples with the `xml` of your own query. The assertions then need adjusting to your content.

## How they are checked

`npm run examples` compiles `examples/**/*.ts` with `tsconfig.examples.json` (strict) and runs each `main.js`; an
example passes when it exits 0. The code blocks of these READMEs are compiled by `npm run docs:check`.
