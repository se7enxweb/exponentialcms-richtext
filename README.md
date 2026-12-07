# @exponentialcms/richtext

[![CI](https://github.com/se7enxweb/exponentialcms-richtext/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-richtext/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

The rich text of [Exponential](https://github.com/se7enxweb/exponential) (the datatype `ezxmltext`) as a typed tree,
and renderers to safe HTML, Markdown and plain text, with your own links, embeds and custom tags. It is for front-end
and server developers who show Exponential content outside the Exponential templates: a site in React, Vue or Astro,
an edge function, a search indexer or a mobile app. No dependencies, no DOM: Node.js 20+, browsers, edge runtimes,
React Native.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Install

```bash
npm i @exponentialcms/richtext
```

> Not on npm yet: until the first release, install it from GitHub with
> `npm i github:se7enxweb/exponentialcms-richtext` (see [installation](docs/installation.md)).

No peer dependencies and no runtime dependencies. It reads the `xml` (and optionally `links`) of a `RichText` field,
which any GraphQL client can fetch; [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client) is
the usual one.

## Quick start

```ts
import { parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';

// the `xml` of a RichText field: { node(urlAlias: "...") { ... on ng_article { body { xml links { ... } } } } }
const tree = parseRichText(article.body.xml);

const html = toHtml(tree, {
  links: article.body.links,                                                // body { xml links { urlId nodeId objectId href anchor } }
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),  // or your own addresses for links into the site
  headingOffset: 1,                                                         // the page has its own h1
});
const markdown = toMarkdown(tree);
const text = toText(tree);
console.log(html, markdown, text);
```

No site at hand? `npm run build && npm run examples` runs 13 examples on sample stored documents.

## Features

- **A typed tree** of the stored XML: paragraphs, headings (levels from section nesting), lists, tables (header
  cells, spans, captions), literals, line breaks, links, anchors, embeds and custom tags, as discriminated unions.
- **Nothing lost**: an element the tree does not know is kept as a `custom` node with its attributes.
- **Safe HTML**: every text and attribute escaped, a fixed set of elements and attributes, link addresses filtered
  (`http`, `https`, `mailto`, `tel`, paths; `javascript:` never, even hidden by control characters).
- **Working links from the API**: pass `links` (the field `links` of `RichText` in GraphQL, Exponential 6.0.15 and
  later) and URL-table, node and object links get the address the site itself links to, resolved by the server
  with the reader's rights (`hrefFromLinks`).
- **Your links and embeds**: a link resolver for node, object and URL-table links (it wins over `links`); your markup
  for embedded objects and custom tags.
- **Markdown** (CommonMark with pipe tables) with escaping, for editors, search and AI tools.
- **Plain text** for excerpts, meta descriptions and search indexes.
- **A safe XML reader**: no DTD, no external entities, bounded nesting (256), typed `XmlParseError` with a position.
- **Deterministic and pure**: no I/O, no state, the same input gives the same bytes.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Bun, Deno 2, Cloudflare Workers, Vercel / Netlify edge, browsers, React Native | current versions | no (pure ES2022, no platform API) |
| TypeScript | 5.x (built with 5.9) | yes |
| Module formats | ESM and CommonJS, both typed | yes (`npm pack --dry-run`) |
| Exponential | the `ezxmltext` stored format, as `RichText.xml` of the GraphQL API (6.0 and later) | sample documents |

## API reference

Every export, with its signature and an example, is in **[docs/api-reference.md](docs/api-reference.md)** (generated
from the TSDoc of the source by `npm run docs:api`). The main exports:

| Export | What it does |
|---|---|
| `parseRichText(xml)` | the stored XML as a typed `RichTextDocument` (blocks and inlines as discriminated unions) |
| `toHtml(document, options?)` | safe HTML: escaped text and attributes, a fixed set of elements, filtered link addresses |
| `toMarkdown(document, options?)` | CommonMark with pipe tables, escaped |
| `toText(document)` | plain text for excerpts, meta descriptions and search indexes |
| `hrefFromLinks(attributes, links)` | the address of a link from the `links` the GraphQL API lists |
| `safeHref(href)`, `escapeHtml(text)` | the URL filter and the escaping the renderers use, for your own callbacks |
| `parseXml(xml)`, `decodeEntities(text)`, `MAX_DEPTH` | the safe XML reader underneath |
| `XmlParseError` | the one error the package throws |
| types | `RichTextDocument`, `Block`, `Inline`, `TableCell`, `LinkAttributes`, `EmbedAttributes`, `RenderOptions`, `RichTextLink`, `XmlNode`, `XmlElement`, `XmlText` |

The element reference ([docs/tree-reference.md](docs/tree-reference.md)) lists every stored element and its node;
[docs/renderers.md](docs/renderers.md) says exactly what each renderer writes.

## Configuration

One options object, `RenderOptions`, taken by `toHtml` and `toMarkdown`; every option is optional. The other
functions take no options. Details and examples: [docs/configuration.md](docs/configuration.md).

| Option | Type | Default | Used by | Description |
|---|---|---|---|---|
| `links` | `readonly RichTextLink[] \| null` | none | `toHtml`, `toMarkdown` | the field `links` of `RichText` (Exponential 6.0.15 or later): a link `resolveLink` leaves `undefined` takes its address from here |
| `resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | the stored `href` | `toHtml`, `toMarkdown` | the address of a link; `null` renders the text without a link; every address still passes `safeHref` |
| `renderEmbed` | `(attributes: EmbedAttributes, inline: boolean) => string \| null \| undefined` | embeds render nothing | `toHtml` | the HTML of an embedded object, inserted as it is: escape what you put in |
| `renderCustom` | `(name, attributes, childrenHtml, inline) => string` | a `div` or `span` with `data-custom="<name>"` | `toHtml` | the HTML of a custom tag or an unknown element |
| `headingOffset` | `number` | `0` | `toHtml`, `toMarkdown` | added to every heading level, clamped to 1 to 6 |

There is no environment variable and no global state.

## Errors

Only `parseXml`, and so `parseRichText`, throws. The renderers never throw on a parsed document. Every message and
limit: [docs/errors.md](docs/errors.md).

| Error | When |
|---|---|
| `XmlParseError` (`position`: the character offset) | the XML is not well formed, has a DTD or entity declaration, has more than one root element, or nests deeper than `MAX_DEPTH` (256) elements |
| an exception from your callback | `resolveLink`, `renderEmbed` or `renderCustom` threw: it is passed through unchanged |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes (unit tests, examples, docs; runtime cases on 22) |
| Bun | 1.x | yes (runtime cases) |
| Deno | 2.x | yes (runtime cases) |
| Cloudflare Workers (workerd) | current | yes (runtime cases, through Miniflare) |
| Vercel / Netlify edge, browsers, React Native | current versions | not tested in CI (pure ES2022, no platform API, so expected to work) |
| TypeScript | 5.x (built with 5.9) | yes |
| Module formats | ESM and CommonJS, both typed | yes (publint, Are the types wrong?) |
| Exponential | the `ezxmltext` stored format, as `RichText.xml` of the GraphQL API (6.0 and later); `RichText.links` needs Exponential 6.0.15 or later | sample documents |

The runtime cases ([test/runtime/cases.mjs](test/runtime/cases.mjs)) parse, render and escape in each runtime.

## Security

The package needs no API key or token: it does no I/O. It is safe in a browser bundle. The stored XML is treated as
untrusted input: `toHtml` escapes every text and attribute, writes a fixed set of elements and attributes, and lets
only `http`, `https`, `mailto`, `tel` and paths through as link addresses (`javascript:` never, even hidden by control
characters). The XML reader reads no DTD and no external entity and bounds the nesting. What stays your job: the HTML
your `renderEmbed` and `renderCustom` callbacks return is inserted as it is, so escape every value with `escapeHtml`.
The key that fetches the XML belongs to your GraphQL client: see its security notes. Model and checklist:
[docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client that fetches
  `RichText.xml` and `links`.
- [@exponentialcms/datatypes](https://github.com/se7enxweb/exponentialcms-datatypes): typed values of every
  Exponential datatype, rich text included.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): typed content queries.
- [@exponentialcms/react](https://github.com/se7enxweb/exponentialcms-react),
  [@exponentialcms/vue](https://github.com/se7enxweb/exponentialcms-vue): framework bindings that render the tree.

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | from the XML of a field to HTML |
| [Installation](docs/installation.md) | npm, pnpm, Yarn, Bun, Deno; runtimes |
| [Configuration](docs/configuration.md) | every option, with type, default and example |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Element reference](docs/tree-reference.md) | every stored element, its node and its output |
| [Renderers](docs/renderers.md) | exactly what each output writes |
| [Security](docs/security.md) | the XSS model and your part |
| [Errors](docs/errors.md), [Caching](docs/caching.md), [SSR/SSG/edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md), [Testing](docs/testing.md), [Performance](docs/performance.md), [Authentication](docs/authentication.md) | guides |
| [Exponential background](docs/exponential-background.md), [Stored format](docs/stored-format.md) | the server and its data |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 13 runnable programs |

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/maintainers.md](docs/maintainers.md). Before a pull request:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
