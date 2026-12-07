# @exponentialcms/richtext

[![CI](https://github.com/se7enxweb/exponentialcms-richtext/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-richtext/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

The rich text of [Exponential](https://github.com/se7enxweb/exponential) (the datatype `ezxmltext`) as a typed tree,
and renderers to safe HTML, Markdown and plain text, with your own links, embeds and custom tags. No dependencies, no
DOM: Node.js 20+, browsers, edge runtimes, React Native.

> Status: 1.0.0, not published to npm yet. Install from GitHub until then (see [installation](docs/installation.md)).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## 30-second quick start

```bash
npm install @exponentialcms/richtext
```

```ts
import { parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';

// the `xml` of a RichText field: { node(urlAlias: "...") { ... on ng_article { body { xml } } } }
const tree = parseRichText(article.body.xml);

const html = toHtml(tree, {
  links: article.body.links,                                                // body { xml links { urlId nodeId objectId href anchor } }
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),  // or your own addresses for links into the site
  headingOffset: 1,                                                         // the page has its own h1
});
const markdown = toMarkdown(tree);
const text = toText(tree);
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

## Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

See [docs/maintainers.md](docs/maintainers.md).

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
