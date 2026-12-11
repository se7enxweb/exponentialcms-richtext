# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The GitHub tag v1.0.1 of this package (and its GitHub release) was never published to npm: the Release
workflow refused it, because the README still said the package was not on npm and the CHANGELOG had no 1.0.1
section. 1.0.2 is the first version on npm; it holds everything v1.0.1 did.

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: `toHtml()` and `toMarkdown()` keep every heading at a valid level: a `headingOffset` that is NaN or infinite counts
  as 0 and a fraction is cut to its whole part (it wrote `<hNaN>` before).
- Added: Runtime cases (test/runtime/cases.mjs) that parse, render, escape and filter addresses in Node.js, Bun,
  Deno and Cloudflare Workers (workerd), and check that every runtime writes the same bytes; CI runs them in all four.
- Updated: The README follows the standard layout of the @exponentialcms packages (install, quick start, API
  reference, configuration, errors, runtime compatibility, security, related packages), and the compatibility tables
  say which runtimes CI really tests. The release gates now fail the CI run.
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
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
