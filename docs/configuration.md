# Configuration reference

**What this is.** Every option of `@exponentialcms/richtext`, with its type, default and an example. The package has
one options object, `RenderOptions`, taken by `toHtml` and `toMarkdown`; the other functions take no options, and the
one tunable limit is a constant. **When to use it.** Whenever you set an option.

Quick example, every option set:

```ts
import { escapeHtml, parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml), {
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
  renderEmbed: (embed, inline) => (inline ? null : `<figure data-object="${embed.objectId ?? ''}"></figure>`),
  renderCustom: (name, attributes, childrenHtml, inline) =>
    inline ? childrenHtml : `<aside class="${escapeHtml(name)}">${childrenHtml}</aside>`,
  headingOffset: 1,
});
```

## RenderOptions

| Option | Type | Default | Used by | Description |
|---|---|---|---|---|
| `resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | none: the stored `href` | `toHtml`, `toMarkdown` | The address of a link. A string is the address (it must still pass `safeHref`); `null` renders the text without a link; `undefined` uses the stored `href`. The link's `anchor` is appended when the address has no `#`. |
| `renderEmbed` | `(attributes: EmbedAttributes, inline: boolean) => string \| null \| undefined` | none: embeds render nothing | `toHtml` | The HTML of an embedded object, inserted as it is: escape what you put in. `null` or `undefined` renders nothing. `inline` is true for `<embed-inline>`. |
| `renderCustom` | `(name: string, attributes: Record<string, string>, childrenHtml: string, inline: boolean) => string` | `<div data-custom="name">` (block) or `<span data-custom="name">` (inline) around the children | `toHtml` | The HTML of a custom tag (or unknown element). `childrenHtml` is already rendered and escaped; `attributes` are raw stored values. |
| `headingOffset` | `number` | `0` | `toHtml`, `toMarkdown` | Added to every heading level; the result is clamped to 1 to 6. Negative values work too (clamped at 1). |

Examples of single options:

```ts
import { parseRichText, toHtml, toMarkdown } from '@exponentialcms/richtext';

const tree = parseRichText(xml);

// links: never link out of the site
toHtml(tree, { resolveLink: (link) => (link.href?.startsWith('/') ? link.href : link.nodeId ? `/node/${link.nodeId}` : null) });

// embeds: a placeholder your client-side code fills in
toHtml(tree, { renderEmbed: (embed) => `<div class="embed" data-object="${embed.objectId ?? ''}" data-node="${embed.nodeId ?? ''}"></div>` });

// custom tags: drop unknown ones but keep their text
toHtml(tree, { renderCustom: (_name, _attributes, childrenHtml) => childrenHtml });

// Markdown for a chat message: start headings at level 3
toMarkdown(tree, { headingOffset: 2 });
```

## Functions without options

| Function | Behavior you cannot change, and how to get another |
|---|---|
| `parseRichText(xml)` | the stored-format rules of [tree-reference.md](tree-reference.md); for other rules, walk `parseXml(xml)` yourself |
| `toText(document)` | the text layout of [renderers.md](renderers.md#totext); for another, walk the tree |
| `parseXml(xml)` | the reader of [the XML reader](tree-reference.md#limits); no settings |
| `safeHref(href)` | the allowed schemes `http`, `https`, `mailto`, `tel`; to allow fewer, check the result again in `resolveLink` |
| `escapeHtml(text)` | escapes `& < > " '` |

## Constants

| Constant | Value | Meaning |
|---|---|---|
| `MAX_DEPTH` | `256` | the deepest element nesting `parseXml` accepts; read-only |

## Environment variables and global state

None. The package reads no environment variable, keeps no state between calls, and has no global configuration. Every
call is a pure function of its arguments (and of your callbacks).
