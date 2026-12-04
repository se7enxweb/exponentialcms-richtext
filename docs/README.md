# Documentation of @exponentialcms/richtext

**What this is.** The map of every page about `@exponentialcms/richtext`, which turns the stored rich text of
Exponential (`ezxmltext`) into a typed tree and renders it to safe HTML, Markdown and plain text, with reading paths
for each kind of reader. **When to use it.** Start here.

Quick example:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

console.log(toHtml(parseRichText('<section><paragraph>Hello <strong>world</strong></paragraph></section>')));
// <p>Hello <strong>world</strong></p>
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [stored-format.md](stored-format.md), [examples 01 to 04](../examples/README.md), [glossary.md](glossary.md), [exponential-background.md](exponential-background.md) |
| **a framework developer** (components, SSR, static sites) | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [renderers.md](renderers.md), [tree-reference.md](tree-reference.md), [security.md](security.md), [caching.md](caching.md), [testing.md](testing.md) |
| **operations** (deploying, monitoring, the CMS side) | [errors.md](errors.md), [security.md](security.md), [performance.md](performance.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [tree-reference.md](tree-reference.md), [upgrading.md](upgrading.md) |

## All pages

### Guides

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | from the XML of a field to HTML, step by step |
| [installation.md](installation.md) | npm, pnpm, Yarn, Bun, Deno; runtimes; module formats |
| [configuration.md](configuration.md) | every option with type, default and example |
| [authentication.md](authentication.md) | why none is needed, and what governs the XML |
| [errors.md](errors.md) | every refusal and limit, what never throws |
| [caching.md](caching.md) | what to cache and how to key it |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | servers, builds, edge, browsers, components |
| [i18n.md](i18n.md) | translations, `lang` and `dir`, links per language |
| [testing.md](testing.md) | sample documents, what to assert, checking a whole site |
| [security.md](security.md) | the XSS model, allow-lists, addresses, the XML reader, your part |
| [performance.md](performance.md) | costs and guidelines |

### Deep dives

| Page | What it covers |
|---|---|
| [tree-reference.md](tree-reference.md) | every stored element, its tree node and its output in each renderer |
| [renderers.md](renderers.md) | exactly what `toHtml`, `toMarkdown` and `toText` write; what Markdown leaves out; your own renderer |
| [stored-format.md](stored-format.md) | the XML Exponential stores |

### Reference

| Page | What it covers |
|---|---|
| [api-reference.md](api-reference.md) | every export, generated from the source's TSDoc |
| [exponential-background.md](exponential-background.md) | the server: GraphQL end point, keys, siteaccesses, content model, datatypes, cache tags, events, webhooks |
| [glossary.md](glossary.md) | the terms these pages use |
| [troubleshooting.md](troubleshooting.md) | symptom, cause, fix |
| [faq.md](faq.md) | short answers |
| [upgrading.md](upgrading.md) | versions, deprecation policy, upgrading |
| [maintainers.md](maintainers.md) | architecture, build, CI, adding elements, releasing |

## Conventions of these pages

- Every TypeScript block is compiled in CI against the built package. Short blocks use the ambient names `xml` (a
  stored text), `doc` (a parsed tree) and `article` (a content item with `body.xml`), declared in
  `scripts/doc-globals.d.ts`.
- "Stored XML" always means the value of `RichText.xml`; "the tree" the result of `parseRichText`.
