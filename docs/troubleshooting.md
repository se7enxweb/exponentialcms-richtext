# Troubleshooting

**What this is.** Symptoms, causes and fixes for everything that commonly surprises people rendering Exponential rich
text. **When to use it.** The output is not what you expected.

Quick example, the first thing to do: look at the tree, not the HTML.

```ts
import { parseRichText } from '@exponentialcms/richtext';

console.log(JSON.stringify(parseRichText(xml), null, 2));
```

## Input

| Symptom | Cause | Fix |
|---|---|---|
| `XmlParseError: a document has exactly one root element at 0` | you passed `RichText.html` or `text`, not `xml`; or several elements without a root | ask for `xml`; a fragment needs one root element |
| `XmlParseError: a DTD or declaration is not read` | the text has `<!DOCTYPE` (it came from an HTML page or another system) | strip it; Exponential never stores one |
| `XmlParseError: ... is not closed` | a truncated value (a column too short, a cut cache entry, a log) | fetch the full value again |
| the document is empty | the field is `null` or empty, or you passed `undefined` (wrong field name, a fragment on another class) | check the GraphQL answer; the field name follows the naming style |
| `&nbsp;` appears as text | the text uses an HTML entity XML does not define | the package keeps unknown entities as written; replace them before parsing if needed |

## Headings

| Symptom | Cause | Fix |
|---|---|---|
| two `<h1>` on the page | the text starts at level 1 and the page has its own `<h1>` | `headingOffset: 1` |
| a heading has an unexpected level | levels come from section nesting, and a `level` attribute wins | inspect the tree; see [tree-reference.md](tree-reference.md#heading-levels) |
| a heading is `<h6>` though nested deeper | levels are clamped to 6 | expected |

## Links

| Symptom | Cause | Fix |
|---|---|---|
| a link renders as plain text | it points into the site (`url_id`, `node_id`, `object_id`) and there is no resolver; or its address is unsafe; or your resolver returned `null` | add `resolveLink`; check the address with `safeHref` |
| links to the URL table never work | `url_id` names a row of the site's URL table; the XML holds no address | load the URLs (or ask the site's templates' `html`) and map `urlId` in `resolveLink` |
| an anchor appears twice in the address | it does not: the anchor is appended only when the address has no `#` | |
| `target` is lost | only `_blank` is written | expected |
| a link's `class` is lost | the HTML renderer writes no stored classes | use a renderer of your own if you need them |

## Embeds and custom tags

| Symptom | Cause | Fix |
|---|---|---|
| images are missing | embeds render only through `renderEmbed` | add it; load the images by the ids in the tree |
| embeds render, but double-escaped (`&amp;lt;`) | you escaped `childrenHtml` or a value twice | escape tree values once; never escape `childrenHtml` |
| a `<div data-custom="...">` appears | a custom tag (or an unknown element) without `renderCustom` | add `renderCustom` for that name |
| `<bold>` or an unknown element inside a paragraph splits it into blocks | at paragraph level only the stored inline elements stay inline | expected for hand-written XML; Exponential stores `<strong>` |
| a paragraph's alignment is lost after a table in the middle of it | only the first part of a split paragraph keeps `align` | expected; see [tree-reference.md](tree-reference.md#paragraphs-that-hold-blocks) |

## Markdown

| Symptom | Cause | Fix |
|---|---|---|
| backslashes everywhere | Markdown syntax characters in text are escaped on purpose | render the Markdown; the backslashes disappear |
| a link ends early | the address contains `)` (not encoded) | encode it in `resolveLink` |
| images missing | embeds have no Markdown form | add them yourself from the tree |

## Text

| Symptom | Cause | Fix |
|---|---|---|
| `<` in `toText` output breaks a page | text is not escaped | escape it before writing HTML |
| list items separated by empty lines | each item is a block | post-process, or walk the tree |

## Getting help

Collect: the package version, a minimal stored XML that shows the problem (no private content), the options you pass,
the output you got and the one you expected.
