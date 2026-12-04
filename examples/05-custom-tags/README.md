# 05: Custom tags

**Shows:** `RenderOptions.renderCustom`, block and inline `custom` nodes, unknown elements.

```bash
npm run build && npm run examples -- 05
```

| Stored | Tree | Default HTML |
|---|---|---|
| `<custom name="factbox">` holding paragraphs, lists, tables, embeds | block `custom`, lifted out of its paragraph | `<div data-custom="factbox">...</div>` |
| `<custom name="underline">text</custom>` | inline `custom` | `<span data-custom="underline">...</span>` |
| any element the tree has no node for (`<mark>`) | `custom` named by the element | as above |

`renderCustom(name, attributes, childrenHtml, inline)` returns HTML: `childrenHtml` is already rendered and escaped,
attribute values are not. Custom tags and their attributes are defined per site (`content.ini [CustomTagSettings]`);
ask the site's administrators for the list.
