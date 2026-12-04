# Changelog

## 1.0.0 (not released yet)

- Added: `links` in `RenderOptions` (`toHtml()`, `toMarkdown()`) and `hrefFromLinks()`: the field `links` of
  `RichText` in GraphQL (Exponential 6.0.15 and later) lists every link of the XML with the address the site itself
  links to, resolved by the server with the reader's rights. A link that `resolveLink` does not resolve takes its
  address from there (by `urlId`, `nodeId`, `objectId`, `nodeRemoteId`, `objectRemoteId`); `href: null` renders the
  text without a link, and every address still passes `safeHref()`. Type `RichTextLink`.

- Updated: `toMarkdown()` percent-encodes `(`, `)`, `<`, `>` and whitespace in link addresses, so an address with a
  `)` no longer ends the link early.
- Updated: documentation: a guide per topic (getting started, installation, configuration, authentication, errors,
  caching, SSR/SSG/edge, languages, testing, security, performance, troubleshooting, FAQ, upgrading, maintainers,
  glossary), an element reference and a renderer reference, an API reference generated from TSDoc with an example
  for every export, and 13 runnable examples on sample stored documents; CI type-checks every code block of the
  documentation and runs the examples.
- Added: `parseRichText()` (the stored XML of ezxmltext as a typed tree), `toHtml()`, `toText()`, `toMarkdown()`,
  `safeHref()`, `escapeHtml()`, and the XML reader `parseXml()`.
