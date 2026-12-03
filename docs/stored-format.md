# The stored format

Exponential keeps a rich text as XML in one `<section>` with the namespaces `image`, `xhtml` and `custom`. Headings sit
in nested sections: the level of a `<header>` is how deep its section is (a `level` attribute wins). A paragraph with
line breaks holds `<line>` elements. Tables, lists, embeds and literals may stand inside a paragraph; the tree lifts
them out as blocks of their own, in their order. Links point to an address (`href`), to the site's URL table
(`url_id`), to a node or an object (`node_id`, `object_id`, their remote ids), with `anchor_name`, `target` and
`xhtml:title`. Custom tags are `<custom name="...">` with `custom:` attributes.
