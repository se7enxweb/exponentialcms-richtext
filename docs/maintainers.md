# Maintainer guide

**What this is.** How `@exponentialcms/richtext` is built, tested, documented and released: architecture, build, CI,
how to add an element, a custom tag behavior or a renderer option, how to follow changes of the stored format, and the
release checklist. **When to use it.** Before your first pull request, and before every release.

Quick example, the full local check CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts    the public API: every export, nothing else
  xml.ts      the XML reader: parseXml, decodeEntities, XmlParseError, MAX_DEPTH
  tree.ts     the stored format to the typed tree: parseRichText and the tree types
  render.ts   toHtml, toMarkdown, toText, safeHref, escapeHtml, RenderOptions
test/         unit tests (node:test)
examples/     runnable examples; _samples/ holds the stored documents they share
scripts/      build, test, docs and examples tooling
docs/         these documents; api-reference.md is generated
```

Three layers, each usable alone: XML text to `XmlElement` (`xml.ts`), `XmlElement` to `RichTextDocument`
(`tree.ts`), tree to output (`render.ts`). The tree is the stable interface between parsing and rendering.

Design rules:

- **No dependencies, no platform APIs.** Pure string processing, so it runs everywhere.
- **Nothing is lost silently.** Unknown elements become `custom` nodes with their attributes.
- **Safe by construction.** Renderers write only a fixed set of elements and attributes; every text and attribute is
  escaped; every address passes `safeHref`; stored attributes are never copied to output.
- **Bounded.** Nesting is capped at `MAX_DEPTH`, so recursion is bounded for every input.
- **Deterministic.** The same input and options always give the same bytes.

## Build

| Script | Does |
|---|---|
| `npm run build` | cleans `dist/`, compiles ESM and CommonJS, marks `dist/cjs` as CommonJS |
| `npm run typecheck` | `tsc --noEmit` over `src` and `test` |
| `npm run lint` | ESLint (typescript-eslint strict) |
| `npm test` | compiles `test/` and runs it with `node --test` |
| `npm run docs:api` | regenerates `docs/api-reference.md` from the TSDoc of `src/` |
| `npm run docs:check` | fails when `api-reference.md` is stale or an export lacks TSDoc or an `@example`; type-checks every code block of README, docs and example READMEs |
| `npm run examples` | compiles `examples/` and runs each `main.ts`; each asserts its output |

`docs:check` and `examples` import the package by its own name, resolved to `dist/`: build first. On a shared host,
run builds niced and one at a time (`nice -n 15`).

## CI

`.github/workflows/ci.yml`, job `check` on Node 20, 22 and 24, for every push to `main`, every pull request and on
demand: lint, typecheck, test, build, docs:check, examples, `npm pack --dry-run`. A change is mergeable only when all
three are green.

## Documentation rules

- Every export of `src/index.ts` has a TSDoc summary and an `@example` with a ` ```ts ` block (enforced).
- `docs/api-reference.md` is generated; never edit it by hand.
- Every Markdown code block names its language; TypeScript blocks are compiled against the built package and may use
  the ambient names of `scripts/doc-globals.d.ts` (`xml`, `doc`, `article`).
- Every page opens with **What this is / When to use it** and a quick example.
- When output changes, update [tree-reference.md](tree-reference.md) and [renderers.md](renderers.md) tables in the
  same commit, and the affected example assertions.

## Adding things

### A new stored element

1. Decide whether it is inline or block. Inline: add its name to the `INLINE` set in `tree.ts` and a `case` in
   `inlines()`. Block: a `case` in `blocks()`; if it may appear inside a paragraph and can hold blocks, add it to
   `BLOCK` too.
2. If it needs a new node type, add it to the `Inline` or `Block` union. **Adding a node type is a breaking change for
   users with exhaustive switches**: it belongs in a major version, or must be introduced as a `custom` node first.
   Prefer mapping new elements to existing node types.
3. Render it in all three renderers (`toHtml`, `toMarkdown`, `toText`); TypeScript's exhaustiveness checks find the
   missing cases.
4. Only fixed elements and escaped values in HTML; never copy a stored attribute through.
5. Tests in `test/richtext.test.ts`, a row in [tree-reference.md](tree-reference.md), the renderer tables in
   [renderers.md](renderers.md), a sample in `examples/_samples/documents.ts` if it is common.

### A new attribute of an existing element

Add it to the attribute type (`LinkAttributes`, `EmbedAttributes`, `TableCell` ...) as an optional field with TSDoc,
read it in `tree.ts` through `optional()` (empty means absent; ids through `int()`), and decide whether a renderer
writes it (if it is written, it must be escaped and, for addresses, filtered). A new optional field is a minor change.

### Custom tag behavior

Custom tags are site-defined, so the package keeps them generic: `name`, `attributes`, `children`, block or inline by
whether they hold blocks. Do not special-case one site's tag in the package. A new generic rule (for example a new
block element a custom tag may hold) is a change to `BLOCK`.

### A new renderer option

Add it to `RenderOptions` with TSDoc stating the default, keep the default output unchanged (minor change), document
it in [configuration.md](configuration.md) and [renderers.md](renderers.md), and add an example or extend one.

### A new datatype

This package covers one datatype, `ezxmltext`. Other datatypes' value types belong in `@exponentialcms/datatypes`.

## Following the stored format

There is no schema to regenerate from: the stored format of `ezxmltext` is defined by the kernel
(`kernel/classes/datatypes/ezxmltext/` and `content.ini [CustomTagSettings]`, `[embed]` settings). When the kernel
gains an element or attribute:

1. The tree already keeps it as `custom` (nothing breaks).
2. Map it to a proper node in a release, as above.
3. Add a real stored sample of it to the tests.

## Release checklist

Releases are made by a maintainer, by hand. **A published version is permanent**: it is never changed, replaced or
withdrawn, on npm or as a git tag. A mistake is fixed by the next version.

1. Decide the version by [upgrading.md](upgrading.md). Check what exists first:
   `git fetch --tags && git tag -l 'v*' --sort=version:refname | tail -5` and `npm view @exponentialcms/richtext versions`.
2. Update `version` in `package.json` and the `CHANGELOG.md` heading in one commit.
3. On a clean checkout: `npm ci` and the full check above; CI green on `main`.
4. `npm pack` and inspect: `dist/`, `src/`, `docs/`, `README.md`, `LICENSE`, `CHANGELOG.md`; no `build-*`.
5. Tag `v<version>`, publish with the maintainers' npm credentials, create the GitHub release with the changelog
   section. Never move, delete or re-create a tag; never re-publish a version.
6. Update dependants (the framework packages) in their own releases.

## Security fixes

Escaping and address filtering are the package's main promise. A bypass is fixed in a private branch, released as a
patch, then announced with the affected versions.
