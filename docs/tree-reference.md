# Element reference: from stored XML to tree to output (deep dive)

**What this is.** Every element of Exponential's stored rich text that `@exponentialcms/richtext` reads, the tree node
it becomes, and what each renderer writes for it, plus the rules for nesting, whitespace and unknown elements.
**When to use it.** Writing a renderer of your own, debugging an unexpected output, or checking whether a stored
element is supported.

Quick example:

```ts
import { parseRichText } from '@exponentialcms/richtext';

parseRichText('<section><paragraph>A <strong>b</strong></paragraph></section>');
// { type: 'document', children: [{ type: 'paragraph', children: [{ type: 'text', value: 'A ' }, { type: 'strong', children: [{ type: 'text', value: 'b' }] }] }] }
```

## The document

| Stored | Tree |
|---|---|
| empty string, whitespace only, `null`, `undefined` | `{ type: 'document', children: [] }` |
| `<?xml ...?><section xmlns:...>...</section>` (the usual stored form) | the root section's content as blocks, at depth 0 |
| any other single root element (`<paragraph>...</paragraph>`) | that element read as a block |
| anything that is not XML the reader accepts | `XmlParseError` |

## Block elements

| Stored element | Tree node | HTML | Markdown | Text |
|---|---|---|---|---|
| `<section>` | none: its content, one level deeper | (its content) | (its content) | (its content) |
| `<header>` | `heading` with `level`, `anchor` (from `anchor_name`) | `<hN id="anchor">` | `#` x N | its text |
| `<paragraph>` | `paragraph` with `align`, `className` (from `class`) | `<p>` (`class="text-<align>"` for left, right, center, justify) | its line | its text |
| `<ul>` / `<ol>` with `<li>` | `list` with `ordered` and `items` (each a list of blocks) | `<ul>` / `<ol>` with `<li>` | `- ` / `1. ` items | `- item` / `1. item` |
| `<table>` with `<tr>`, `<th>`, `<td>` | `table` with `rows` of `TableCell`, `caption` (from `custom:caption`), `className` | `<table><caption><tbody><tr><th>/<td>` | a pipe table | rows, cells parted by tabs |
| `<literal>` | `literal` with `value` (all text inside, exactly), `className` | `<pre>` | a fenced code block | the value |
| `<embed>` | block `embed` with `EmbedAttributes` | `renderEmbed(attributes, false)`, else nothing | nothing | nothing |
| `<custom name="x">` holding blocks | block `custom` with `name`, `attributes`, `children` (blocks) | `renderCustom(...)`, else `<div data-custom="x">` | its content | its content |
| any other element at block level | block `custom` named by the element | as above | its content | its content |

## Inline elements

| Stored element | Tree node | HTML | Markdown | Text |
|---|---|---|---|---|
| text | `text` | escaped | escaped for Markdown | as is |
| `<strong>`, `<bold>` | `strong` | `<strong>` | `**...**` | its text |
| `<emphasize>`, `<italic>` | `emphasis` | `<em>` | `*...*` | its text |
| `<link>` | `link` with `LinkAttributes` | `<a href>` when an address resolves and is safe, else its content | `[...](address)` or its content | its text |
| `<anchor name="x"/>` | `anchor` with `name` | `<a id="x"></a>` (nothing without a name) | nothing | nothing |
| `<line>` (inside a paragraph) | its content followed by `break`, but no break after the last line | `<br />` | two spaces and a newline | a newline |
| `<embed-inline>` | inline `embed` | `renderEmbed(attributes, true)`, else nothing | nothing | nothing |
| `<custom name="x">` without blocks | inline `custom` | `renderCustom(...)`, else `<span data-custom="x">` | its content | its content |
| any other element inside `strong`, `emphasis`, `link`, `custom` or `line` | inline `custom` named by the element | as above | its content | its content |

## Attributes read

| Element | Stored attribute | Tree field |
|---|---|---|
| `header` | `level` (digits) | `level` (wins over the section depth) |
| `header` | `anchor_name` | `anchor` |
| `paragraph` | `align`, `class` | `align`, `className` (first paragraph part only, see below) |
| `link` | `href` | `href` |
| `link` | `url_id`, `node_id`, `object_id` (digits) | `urlId`, `nodeId`, `objectId` |
| `link` | `object_remote_id`, `node_remote_id` | `objectRemoteId`, `nodeRemoteId` |
| `link` | `anchor_name`, `target`, `class` | `anchor`, `target`, `className` |
| `link` | `title`, else `xhtml:title` | `title` |
| `embed`, `embed-inline` | `object_id`, `node_id` (digits), `view`, `size`, `align`, `class` | `objectId`, `nodeId`, `view`, `size`, `align`, `className` |
| `embed`, `embed-inline` | every attribute | `raw` |
| `table` | `custom:caption`, `class` | `caption`, `className` |
| `th`, `td` | `xhtml:colspan` or `colspan`, `xhtml:rowspan` or `rowspan` (digits), `align` | `colspan`, `rowspan`, `align` |
| `literal` | `class` | `className` |
| `custom` | `name` | `name` (the element name when absent) |
| `custom`, unknown elements | every attribute | `attributes` |

Rules: an empty attribute is treated as absent; ids are numbers only when the stored value is all digits (`"12a"`
gives no id); attribute values are decoded (`&amp;` is `&`).

## Fields kept in the tree but not written by `toHtml`

The tree keeps more than the built-in HTML renderer writes. Use a renderer of your own if you need them:

| Field | Not written as |
|---|---|
| `paragraph.className`, `table.className`, `literal.className`, `link.className` | a `class` attribute |
| `paragraph.align` other than left, right, center, justify | anything |
| `TableCell.align` | an `align` or `class` attribute |
| `link.target` other than `_blank` | a `target` attribute |
| `table` header rows | a `<thead>` (all rows go in one `<tbody>`) |

## Heading levels

The level is the `level` attribute when it is all digits; otherwise the depth of the section the header is in, at
least 1. Then it is clamped to 1 to 6. The root `<section>` is depth 0, its child sections depth 1:

```text
<section>                       depth 0
  <header>A</header>            level 1 (max(1, 0))
  <section>                     depth 1
    <header>B</header>          level 1
    <section>                   depth 2
      <header>C</header>        level 2
```

Exponential's editor puts the first heading in a nested section, so stored texts usually start at level 1. Renderers
add `headingOffset` and clamp to 1 to 6 again.

## Paragraphs that hold blocks

In the stored format, lists, tables, literals, embeds and block custom tags sit **inside** a `<paragraph>`. The tree
splits such a paragraph:

```text
<paragraph align="center">Before <table>...</table> After</paragraph>
```

becomes three blocks: a `paragraph` "Before " (with `align`), a `table`, and a `paragraph` "After" (**without**
`align`: only the first part keeps the paragraph's `align` and `class`). Parts that hold only whitespace are dropped.

Which children are lifted: every element that is not inline (`strong`, `emphasize`, `link`, `anchor`, `line`,
`embed-inline`), except a `<custom>` that holds no block. Note that `<bold>` and `<italic>` and unknown elements are
**not** in the inline set at paragraph level, so directly inside a paragraph they are lifted as blocks (`<bold>` as a
block `custom` named `bold`). The stored format of Exponential uses `<strong>` and `<emphasize>`; the aliases matter
only for hand-written XML, where they work inside other inline elements.

## Whitespace

- Text is kept exactly as stored, inside paragraphs and literals. HTML collapses whitespace on display; Markdown and
  text output keep it.
- A run of text between blocks (at section level) becomes a paragraph only when it holds more than whitespace.
- Paragraphs and headings in `toText` output are trimmed.

## Unknown elements

Nothing is dropped silently. An element the tree has no node for becomes `custom` with the element's name and all
its attributes, so content of a newer kernel, or of an extension, survives and can be rendered with `renderCustom`.

## Limits

| Limit | Value | Past it |
|---|---|---|
| element nesting | `MAX_DEPTH` = 256 | `XmlParseError` |
| heading level | 1 to 6 | clamped |
| document size | none in the package | parse time and memory grow linearly; limit input size yourself if it comes from strangers |
