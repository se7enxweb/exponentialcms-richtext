# 03: Links

**Shows:** `RenderOptions.resolveLink`, `LinkAttributes`, anchors, `target="_blank"`, titles, and how unsafe or
unresolved links render.

```bash
npm run build && npm run examples -- 03
```

| `resolveLink` returns | The link |
|---|---|
| a string | that address, if `safeHref` accepts it; the link's `anchor` is appended when the address has no `#` |
| `undefined` (or no resolver) | the stored `href`, if any and safe |
| `null` | no `<a>`: the text only |

Links into the site (`url_id`, `node_id`, `object_id` and the remote ids) carry no address in the XML: only your
resolver can turn them into one. `target="_blank"` (and no other target) is kept, always with
`rel="noopener noreferrer"`.
