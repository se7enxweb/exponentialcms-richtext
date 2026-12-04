# Caching

**What this is.** What to cache when you render rich text (the XML, the tree, the output), how to key it, and when
to throw it away. **When to use it.** Pages with long texts, many renders of the same content, or a CDN.

Quick example, cache the rendered HTML under the content's id and version:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const rendered = new Map<string, string>();
function render(contentId: number, version: number, stored: string | null): string {
  const key = `${contentId}:${version}`;
  let html = rendered.get(key);
  if (html === undefined) {
    html = toHtml(parseRichText(stored), { headingOffset: 1 });
    rendered.set(key, html);
  }
  return html;
}
```

## The package caches nothing

Every call parses or renders from scratch, with no module state. That keeps it correct and makes the cache your
choice. Parsing and rendering are fast (see [performance.md](performance.md)); cache when a page renders the same
long text many times, or when your resolvers are expensive.

## What to cache

| Cache | Key | Invalidate when | Good for |
|---|---|---|---|
| the GraphQL answer (with `xml`) | your query and variables, tagged with the answer's cache tags | the server's events (webhooks) purge the tags | everything else follows from it |
| the tree (`parseRichText` result) | content id + version + language | a new version is published | several renderers of one text; sending the tree to a browser |
| the HTML / Markdown / text | content id + version + language + everything your resolvers depend on | a new version, or a change of what the resolvers read | hot pages |

The tree is JSON-serializable, so it can live in Redis, a KV store or a file.

## Keys that are complete

The output depends on more than the text. Include in the key everything that changes it:

- the **version** (or `modified` time) of the content: a new version is a new text;
- the **language**: each translation is its own text;
- the **renderer and its options**: `headingOffset`, which resolvers;
- what **resolvers read**: if `resolveLink` turns a node id into the node's URL alias, a moved node changes the HTML
  without any change to the text. Either include those addresses' versions, or purge on the linked node's events
  too (its `l<node>` cache tag), or resolve to stable addresses (`/node/60`) and redirect there.

## With cache tags

If you fetch with `@exponentialcms/client`, `result.cacheTags` names the content the answer shows. Store the
rendered HTML under those tags and purge by webhook events, as for any answer. For texts whose links are resolved
to aliases, add the tags of the linked nodes (`l<nodeId>`) to the entry yourself:

```ts
import { parseRichText, toHtml, type Block, type Inline } from '@exponentialcms/richtext';

function linkedNodes(blocks: Block[]): number[] {
  const fromInline = (nodes: Inline[]): number[] =>
    nodes.flatMap((n) => (n.type === 'link' && n.attributes.nodeId !== undefined ? [n.attributes.nodeId] : 'children' in n ? fromInline(n.children) : []));
  return blocks.flatMap((b) =>
    b.type === 'paragraph' || b.type === 'heading' ? fromInline(b.children)
    : b.type === 'list' ? b.items.flatMap(linkedNodes)
    : b.type === 'table' ? b.rows.flat().flatMap((c) => linkedNodes(c.children))
    : b.type === 'custom' ? linkedNodes(b.children) : [],
  );
}
const tree = parseRichText(xml);
const extraTags = linkedNodes(tree.children).map((id) => `l${id}`);
const html = toHtml(tree);
```

## Drafts

A draft (read with a preview token) must never reach a shared cache, nor overwrite the published entry. Key previews
separately (by token) or do not cache them at all, and send the page with `Cache-Control: private, no-store`.

## CDN

The HTML this package produces is deterministic: the same tree and options give byte-identical output. A CDN can cache
pages that contain it like any other page; purge by the content's tags.
