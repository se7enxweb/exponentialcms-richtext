# Errors and limits

**What this is.** Every way `@exponentialcms/richtext` refuses input, every limit, and what never throws. **When to
use it.** Writing error handling around rendering, or reading an `XmlParseError` in a log.

Quick example:

```ts
import { parseRichText, toHtml, XmlParseError } from '@exponentialcms/richtext';

try {
  console.log(toHtml(parseRichText(xml)));
} catch (error) {
  if (error instanceof XmlParseError) console.warn(`unreadable rich text at ${error.position}`);
  else throw error;
}
```

## What throws

Only `parseXml`, and so `parseRichText`, throws, and only `XmlParseError`:

| Message (start) | Cause |
|---|---|
| `unclosed comment` | `<!--` without `-->` |
| `unclosed CDATA` | `<![CDATA[` without `]]>` |
| `unclosed processing instruction` | `<?` without `?>` |
| `a DTD or declaration is not read` | `<!DOCTYPE ...>`, `<!ENTITY ...>` or any other `<!` that is not a comment or CDATA |
| `unclosed end tag` | `</name` without `>` |
| `end tag </x> does not match <y>` | tags close in the wrong order, or an end tag with nothing open |
| `not a tag name` | `<` followed by something that is not a name (`< a>`, `<1>`) |
| `not an attribute` | junk inside a tag |
| `an attribute without a value` | `<a b>` |
| `an unquoted attribute` | `<a b=1>` |
| `an unclosed attribute` | `<a b="1>` |
| `nested deeper than 256 elements` | more than `MAX_DEPTH` open elements |
| `<x> is not closed` | the text ends with elements still open |
| `a document has exactly one root element` | no element, or several at the top level (only text, or `<a/><b/>`) |

Every message ends with ` at <position>`, and `error.position` holds that character offset (0-based, in the string you
passed). `error.name` is `XmlParseError`; it is an `Error`.

## What never throws

| Call | Why |
|---|---|
| `parseRichText(null)`, `parseRichText(undefined)`, `parseRichText('')`, `parseRichText('   ')` | an empty document |
| `toHtml`, `toMarkdown`, `toText` on any tree from `parseRichText` | the renderers handle every node type |
| `safeHref`, `escapeHtml`, `decodeEntities` | total functions over strings |

Your callbacks (`resolveLink`, `renderEmbed`, `renderCustom`) can throw; their errors pass through the renderer
unchanged, and nothing is returned. Catch inside them if one bad link must not break a page.

## Things that are not errors

The package prefers keeping content to refusing it. These produce output, not exceptions:

| Input | Result |
|---|---|
| an unknown element | a `custom` node, rendered as `div`/`span` with `data-custom` |
| an unknown entity (`&nbsp;`) | kept as written (`&nbsp;` text, escaped to `&amp;nbsp;` in HTML) |
| a character reference to 0 or beyond U+10FFFF | kept as written |
| an unsafe link address | the link's text without `<a>` |
| a link into the site without a resolver | the link's text without `<a>` |
| an embed without `renderEmbed` | nothing |
| a heading level outside 1-6 | clamped |
| a non-numeric id (`node_id="12a"`) | no id |
| a table row with fewer cells than the first | a shorter row (HTML and Markdown) |

If you need to detect these (for an editor's checker), walk the tree: [tree-reference.md](tree-reference.md).

## Where input comes from, and how often it is broken

Exponential stores well-formed XML, so an `XmlParseError` on a server's `RichText.xml` means something else went wrong
(a truncated value from a cache, a value from another system, an old import). Text from strangers (a form, an API of
yours) can be anything: treat `XmlParseError` as a normal outcome there.

## Recommended handling

| Context | On `XmlParseError` |
|---|---|
| a page render | log with the content id and `position`; fall back to `RichText.html` or `text`; never a 500 for the whole page |
| a static build | fail the build, naming the content: a broken text should be fixed in the CMS |
| an import or migration | collect and report all failures, continue with the rest |
| an editor preview | show the message and position to the editor |
