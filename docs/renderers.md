# Renderers: HTML, Markdown and text (deep dive)

**What this is.** Exactly what `toHtml`, `toMarkdown` and `toText` write, how the options change it, and the known
limits of each. **When to use it.** Choosing an output, writing resolvers, or explaining a surprising result.

Quick example:

```ts
import { parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';

const tree = parseRichText('<section><paragraph>A <strong>b</strong> &amp; c</paragraph></section>');
toHtml(tree);      // '<p>A <strong>b</strong> &amp; c</p>'
toMarkdown(tree);  // 'A **b** & c'
toText(tree);      // 'A b & c'
```

## Choosing

| Output | For | Options |
|---|---|---|
| `toHtml` | web pages, e-mails, previews | `resolveLink`, `links`, `renderEmbed`, `renderCustom`, `headingOffset` |
| `toMarkdown` | editors, search indexes, AI tools, chat messages, Git-based sites | `resolveLink`, `links`, `headingOffset` |
| `toText` | meta descriptions, excerpts, notifications, plain-text e-mail, search | none |
| your own walk of the tree | React/Vue/Svelte components, native apps, PDFs | your own |

## toHtml

| Node | Output |
|---|---|
| paragraph | `<p>...</p>`, with `class="text-left"`, `text-right`, `text-center` or `text-justify` when `align` is one of those |
| heading | `<hN>` with N = level + `headingOffset`, clamped to 1-6; `id` from `anchor` |
| list | `<ul>` / `<ol>`, each item `<li>` holding its blocks |
| table | `<table>`, `<caption>` when there is one, one `<tbody>`, `<tr>`, `<th>` / `<td>` with `colspan` / `rowspan` above 1 |
| literal | `<pre>` with the escaped value |
| block embed | `renderEmbed(attributes, false)`; nothing without it or when it returns `null`/`undefined` |
| block custom | `renderCustom(name, attributes, childrenHtml, false)`, else `<div data-custom="name">` |
| text | escaped: `& < > " '` |
| strong / emphasis | `<strong>` / `<em>` |
| break | `<br />` |
| anchor | `<a id="name"></a>`; nothing when the name is empty |
| link | `<a href="...">`, see below |
| inline embed | `renderEmbed(attributes, true)` |
| inline custom | `renderCustom(name, attributes, childrenHtml, true)`, else `<span data-custom="name">` |

Blocks are joined with `\n`. Inside list items and table cells, blocks are joined the same way. An embed that renders
nothing still leaves its `\n` separator (two newlines between its neighbours), which is invisible in HTML.

### Links

1. If `resolveLink` is given, it is called with the link's `LinkAttributes`.
2. Its result: a string is the address; `null` means "no link, text only"; `undefined` means "look further".
3. Without a resolver, or on `undefined`: when `links` is given (the field `links` of `RichText` in GraphQL), the
   entry that names the link (`hrefFromLinks`: by `urlId`, `nodeId`, `objectId`, `nodeRemoteId`, `objectRemoteId`,
   an entry with the same anchor first) gives its `href`; an entry with `href: null` (the reader may not read the
   content, or the address is unsafe) means "no link, text only".
4. Otherwise the stored `href`, or no link when there is none (`url_id`, `node_id` and `object_id` links carry no
   `href`).
5. When the link has an `anchor` and the address has no `#`, `#anchor` is appended.
6. The address must pass `safeHref`; otherwise no link, text only. This applies to your resolver's result and to the
   addresses of `links` too.
7. `target="_blank"` is written with `rel="noopener noreferrer"`; other targets are dropped.
8. `title` is written when present. `className` is not.

### renderEmbed and renderCustom

Both return **HTML strings that are inserted as they are**. Escape every value you put in with `escapeHtml`. For
`renderCustom`, `childrenHtml` is already rendered by the package (escaped); `attributes` are raw. Returning `''`
from `renderCustom` drops the tag and its content; returning `childrenHtml` drops only the wrapper.

## toMarkdown

| Node | Output |
|---|---|
| paragraph | its inline Markdown |
| heading | `#` repeated level + `headingOffset` (1-6) times, a space, the text |
| list | `- ` or `1. `, `2. ` ...; an item's further lines indented by the marker's width |
| table | `| a | b |`, then `| --- | --- |` (as many as cells in the first row), then the rows; cell content joined into one line |
| literal | a fenced block with three backticks; any three backticks inside are broken with a zero-width space |
| embed, anchor | nothing |
| custom | its content |
| text | escaped (see below) |
| strong / emphasis | `**...**` / `*...*` |
| break | two spaces and a newline |
| link | `[text](address)` with whitespace in the address percent-encoded; text only without an address |

Blocks are parted by an empty line; blocks that would be empty are dropped.

**Escaping.** In text, these characters get a backslash: `\`, a backtick, `*`, `_`, `[`, `]`, `<`, `>`, `#`, `|`, `!`,
`~`. A line that starts with `-`, `+`, `=` or a number followed by `.` or `)` and then a space gets its marker escaped
(`\- `, `1\. `), so it does not become a list or a heading underline.

Link addresses are written as one Markdown destination: `(`, `)`, `<`, `>` and whitespace are percent-encoded
(`/wiki/Foo_(bar)` becomes `/wiki/Foo_%28bar%29`), so no address can end a link early.

### What the Markdown output leaves out

- Link titles, anchors (`<a id>`), alignment and table captions have no Markdown form and are dropped.
- A table's first row is always the header row, whether or not its cells are `<th>`. Cells holding several blocks
  are joined with spaces; `colspan` is not represented.
- Headings are not indented inside list items (a heading inside a list item is unusual in stored texts).
- `renderEmbed` and `renderCustom` are not called.

## toText

| Node | Output |
|---|---|
| paragraph, heading | the text, trimmed |
| break | a newline |
| list | each item a block of its own: `- ` or `1. ` and the item's blocks joined by spaces |
| table | each row a block of its own, cells parted by a tab, a cell's blocks joined by spaces |
| literal | as stored |
| custom | its blocks |
| embed, anchor | nothing |

Blocks are parted by an empty line; empty blocks are dropped. Nothing is escaped.

## Writing your own renderer

The tree is the stable interface. A component renderer is a `switch` over `type`:

```ts
import type { Block, Inline } from '@exponentialcms/richtext';

// a framework-neutral sketch: produce an element description your UI library turns into nodes
type Element = { tag: string; props?: Record<string, string>; children: (Element | string)[] };

function inline(node: Inline): Element | string {
  switch (node.type) {
    case 'text': return node.value; // your framework escapes text
    case 'strong': return { tag: 'strong', children: node.children.map(inline) };
    case 'emphasis': return { tag: 'em', children: node.children.map(inline) };
    case 'break': return { tag: 'br', children: [] };
    case 'anchor': return { tag: 'a', props: { id: node.name }, children: [] };
    case 'link': return { tag: 'a', props: { href: node.attributes.href ?? '#' }, children: node.children.map(inline) };
    case 'embed': return { tag: 'span', props: { 'data-object': String(node.attributes.objectId ?? '') }, children: [] };
    case 'custom': return { tag: 'span', props: { 'data-custom': node.name }, children: node.children.map(inline) };
  }
}

function block(node: Block): Element {
  switch (node.type) {
    case 'paragraph': return { tag: 'p', children: node.children.map(inline) };
    case 'heading': return { tag: `h${node.level}`, children: node.children.map(inline) };
    case 'list': return { tag: node.ordered ? 'ol' : 'ul', children: node.items.map((item) => ({ tag: 'li', children: item.map(block) })) };
    case 'table': return { tag: 'table', children: node.rows.map((row) => ({ tag: 'tr', children: row.map((cell) => ({ tag: cell.header ? 'th' : 'td', children: cell.children.map(block) })) })) };
    case 'literal': return { tag: 'pre', children: [node.value] };
    case 'embed': return { tag: 'figure', props: { 'data-object': String(node.attributes.objectId ?? '') }, children: [] };
    case 'custom': return { tag: 'div', props: { 'data-custom': node.name }, children: node.children.map(block) };
  }
}
```

When you write your own renderer, you take over the safety rules: run every `href` through `safeHref`, and let your
framework escape text and attributes (never insert tree text as raw HTML).
