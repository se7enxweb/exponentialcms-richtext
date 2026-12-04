# The stored format

**What this is.** A short description of how Exponential stores a rich text (`ezxmltext`), the input of
`parseRichText`. **When to use it.** Writing fixtures, reading raw XML, or debugging the tree. The full element table
is in [tree-reference.md](tree-reference.md).

Quick example, a complete stored text:

```xml
<?xml version="1.0" encoding="utf-8"?>
<section xmlns:image="http://ez.no/namespaces/ezpublish3/image/" xmlns:xhtml="http://ez.no/namespaces/ezpublish3/xhtml/" xmlns:custom="http://ez.no/namespaces/ezpublish3/custom/"><section><header>Title</header><paragraph>Text with a <link node_id="60">link</link>.</paragraph></section></section>
```

Exponential keeps a rich text as XML in one `<section>` with the namespaces `image`, `xhtml` and `custom`. Headings sit
in nested sections: the level of a `<header>` is how deep its section is (a `level` attribute wins). A paragraph with
line breaks holds `<line>` elements. Tables, lists, embeds and literals may stand inside a paragraph; the tree lifts
them out as blocks of their own, in their order. Links point to an address (`href`), to the site's URL table
(`url_id`), to a node or an object (`node_id`, `object_id`, their remote ids), with `anchor_name`, `target` and
`xhtml:title`. Custom tags are `<custom name="...">` with `custom:` attributes. Embedded objects are `<embed>` (block)
and `<embed-inline>`, with `object_id` or `node_id`, `view`, `size`, `align` and `custom:` attributes.

The GraphQL API answers this text as `RichText.xml`. The same field has `html` (rendered by the site's templates),
`text` and `excerpt(length:)`.
