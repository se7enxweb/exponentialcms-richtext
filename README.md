# @exponentialcms/richtext

The rich text of [Exponential](https://github.com/se7enxweb/exponential) (the datatype ezxmltext) as a typed tree, and
renderers to HTML, plain text and Markdown. No dependency; Node 20+, browsers, edge runtimes.

> Status: 1.0.0, not published yet.

The GraphQL API answers a rich text field as `RichText { html text xml excerpt }`. `html` is rendered by the site's
templates and is the easiest choice for a page. Ask for `xml` when the front end renders the text itself: its own
components for links, embedded images and custom tags, Markdown for an editor or an AI tool.

```ts
import { parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';

const doc = parseRichText(article.body.xml);
const html = toHtml(doc, {
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),   // url_id, node_id, object_id links
  renderEmbed: (embed) => `<img src="/media/${embed.objectId}" alt="">`,       // your markup, escaped by you
  headingOffset: 1,                                                           // the page has its own h1
});
const markdown = toMarkdown(doc);
const text = toText(doc);
```

## The tree

Blocks: `paragraph` (with `align`), `heading` (level from the nesting of sections, `anchor`), `list` (`ordered`,
`items`), `table` (`rows` of cells with `header`, `colspan`, `rowspan`; `caption`), `literal`, `embed`, `custom`.
Inline: `text`, `strong`, `emphasis`, `link` (`href`, `urlId`, `nodeId`, `objectId`, remote ids, `anchor`,
`target`, `title`), `anchor`, `break` (the lines of a paragraph), inline `embed`, inline `custom`.
A tag the tree has no node for is kept as `custom` with its attributes, so nothing of a newer kernel is lost.

## Safety

- Every text and attribute is escaped in HTML and Markdown.
- Addresses are kept only for `http`, `https`, `mailto`, `tel` and relative paths; `javascript:`, `data:` and
  protocol-relative addresses are dropped (the link keeps its text), also when control characters hide the scheme.
- Links into the site (`url_id`, `node_id`, `object_id`) and embeds are rendered only through your resolvers.
- The XML reader reads no DTD and no external entity.

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
