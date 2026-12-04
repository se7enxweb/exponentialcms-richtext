# 02: Walking the tree

**Shows:** `RichTextDocument`, `Block`, `Inline`, `TableCell`, and how to write your own function over the tree.

```bash
npm run build && npm run examples -- 02
```

The tree is a discriminated union on `type`: a `switch` over it is checked by TypeScript, so a renderer of your own
(React, Vue, Svelte components, a PDF writer) handles every node or fails to compile. Plain data means it is
JSON-serializable: parse on the server, cache the tree, render it anywhere.

See [docs/tree-reference.md](../../docs/tree-reference.md) for every node and field.
