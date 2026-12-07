# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/richtext`. **When to use it.** Before
opening an issue.

Quick example: *Can I use it without TypeScript?* Yes:

```js
import { parseRichText, toHtml } from '@exponentialcms/richtext';
console.log(toHtml(parseRichText('<section><paragraph>Hi</paragraph></section>')));
```

**Why not just use `RichText.html` from the server?**
Use it when it fits. Parse `xml` when you need your own addresses for links, your own image components, custom tags
as components, Markdown, or the structure.

**Does it support the newer `ezrichtext` (DocBook) format of other platforms?**
No. It reads the stored format of Exponential's `ezxmltext` datatype. Unknown elements are kept as `custom`, so a
document in another format will parse if it is XML, but will not render meaningfully.

**Does it sanitize arbitrary HTML?**
No. It renders its own tree to a fixed set of elements and never passes stored markup through. It is not an HTML
sanitizer for other input.

**Does it need a DOM or `DOMParser`?**
No. It has its own small XML reader, so it runs on servers, edge runtimes and React Native.

**Is the output stable?**
Yes: deterministic, and only changed in major versions or by bug fixes noted in the changelog.

**Why are embedded images left out?**
The XML names objects by id. Only your application knows how to load and show them: pass `renderEmbed`.

**How do I get the image URLs for embeds?**
Collect `objectId`s from the tree, ask the server for those objects' image variations in one query, then render
from a `Map` ([example 12](../examples/12-graphql-answer/README.md)).

**Can I write rich text with this package?**
No, it only reads. To write a rich text field, send a `FieldInput` with `format: HTML` or `format: TEXT`
(`@exponentialcms/write`).

**Why does the first heading become `<h1>`?**
Stored texts usually start at level 1. Pass `headingOffset: 1` inside a page that has its own `<h1>`.

**How do I add classes to paragraphs?**
The tree has `className`; the built-in HTML renderer does not write stored classes (safety). Use `renderCustom`
for custom tags, or render the tree yourself.

**Is it free?**
Yes: MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
