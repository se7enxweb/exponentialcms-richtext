# Performance

**What this is.** What parsing and rendering cost, how they grow, and how to keep rendering cheap. **When to use it.**
Pages with long texts, builds of many pages, or a render in a hot path.

Quick example, parse once, render many:

```ts
import { parseRichText, toHtml, toText } from '@exponentialcms/richtext';

const tree = parseRichText(xml);      // the costly part: do it once
const html = toHtml(tree);             // each render walks the tree once
const description = toText(tree).slice(0, 160);
```

## Costs

| Step | Grows with | Notes |
|---|---|---|
| `parseXml` | the length of the text | one pass, string slicing and small regular expressions; no DOM |
| `parseRichText` | the number of elements | one pass over the XML tree; paragraphs holding blocks are split in the same pass |
| `toHtml`, `toMarkdown`, `toText` | the number of nodes | one recursive walk, string concatenation |
| your callbacks | how many links, embeds, custom tags | called once per node; make them cheap (no I/O inside) |

Measured on a shared server (Node 22, parse and `toHtml` together, averaged over 200 runs): the 800-byte sample
`structures` of the examples took about 0.3 ms, and the same content repeated to 79 KB about 10 ms. Cost grows
linearly with size. Measure your own texts:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const started = performance.now();
for (let i = 0; i < 1000; i++) toHtml(parseRichText(xml));
console.log(`${((performance.now() - started) / 1000).toFixed(3)} ms per parse and render`);
```

## Guidelines

1. **Parse once per text and request.** Keep the tree if you render it more than once (HTML for the page, text for the
   meta description).
2. **No I/O in callbacks.** `resolveLink` and `renderEmbed` run synchronously, once per node. Load what they need
   before rendering (collect ids from the tree, one GraphQL query), then look it up in a `Map`.
3. **Cache the output** of hot pages, keyed by content id, version and language ([caching.md](caching.md)).
4. **Do not ask for `xml` when you do not need it.** `RichText.html` is rendered (and cached) by the server; `text`
   and `excerpt` are cheaper still.
5. **Render on the server** for pages; send the tree to the client only when components need it.

## Limits that protect performance

Nesting is capped at 256 elements (`MAX_DEPTH`), so recursion depth is bounded for every input. Size is not capped:
limit input from strangers yourself.

## Bundle size

The package is small, has no dependencies and is tree-shakable. A client bundle that only uses `parseRichText` and
`toText` leaves the HTML and Markdown renderers out.
