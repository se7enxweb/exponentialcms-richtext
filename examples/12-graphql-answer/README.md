# 12: From a GraphQL answer to a page

**Shows:** reading `RichText.xml` from an answer, `null` handling, collecting embeds from the tree for a second query,
and rendering with what was loaded.

```bash
npm run build && npm run examples -- 12
```

The query that gives the XML:

```graphql
{ node(urlAlias: "harbour") { name ... on ng_article { body { xml } } } }
```

Use `@exponentialcms/client` (or any GraphQL client) to send it. This example uses a fixed answer so it runs without
a site. `RichText` also has `html` (rendered by the site's templates), `text` and `excerpt(length:)`: ask for `xml`
only when you render it yourself.
