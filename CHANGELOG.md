# Changelog

## 1.0.0 (not released yet)

- Updated: `toMarkdown()` percent-encodes `(`, `)`, `<`, `>` and whitespace in link addresses, so an address with a
  `)` no longer ends the link early.
- Updated: documentation: a guide per topic (getting started, installation, configuration, authentication, errors,
  caching, SSR/SSG/edge, languages, testing, security, performance, troubleshooting, FAQ, upgrading, maintainers,
  glossary), an element reference and a renderer reference, an API reference generated from TSDoc with an example
  for every export, and 13 runnable examples on sample stored documents; CI type-checks every code block of the
  documentation and runs the examples.
- Added: `parseRichText()` (the stored XML of ezxmltext as a typed tree), `toHtml()`, `toText()`, `toMarkdown()`,
  `safeHref()`, `escapeHtml()`, and the XML reader `parseXml()`.
