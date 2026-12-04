# Getting started

**What this is.** A guided first hour with `@exponentialcms/richtext`: from the stored XML of a rich text field to
safe HTML with your own links and images, Markdown and plain text. **When to use it.** Your front end renders
Exponential rich text (ezxmltext) itself instead of using the server's `RichText.html`.

Quick example:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(article.body.xml), {
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
});
```

## Do you need this package?

The GraphQL API answers a rich text field as `RichText { html text xml excerpt(length:) }`:

| You want | Ask for | Package needed |
|---|---|---|
| the text as the site's own templates render it | `html` | no |
| plain text or a short excerpt | `text`, `excerpt(length: 200)` | no |
| your own components for links, images and custom tags | `xml` | **yes** |
| Markdown (editors, AI tools, search) | `xml` | **yes** |
| links pointing to your front end's addresses, not the CMS's | `xml` | **yes** |
| the structure (headings, an outline, the embedded objects) | `xml` | **yes** |

## Step 1: install

```bash
npm install @exponentialcms/richtext
```

No dependencies; Node.js 20+, browsers and edge runtimes. Other tools: [installation.md](installation.md).

## Step 2: get the XML

With any GraphQL client, ask for `xml` of the field (here a field `body` of the class `ng_article`):

```graphql
{ node(urlAlias: "fitness/ten-minutes-of-mobility") { name ... on ng_article { body { xml } } } }
```

With `@exponentialcms/client` this is `client.request(...)`; with nothing but `fetch`:

```ts
const response = await fetch('https://www.example.com/api/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Siteaccess': 'site' },
  body: JSON.stringify({
    query: '{ node(urlAlias: "fitness/ten-minutes-of-mobility") { name ... on ng_article { body { xml } } } }',
  }),
});
const answer = (await response.json()) as { data: { node: { name: string; body?: { xml: string | null } | null } | null } };
const stored = answer.data.node?.body?.xml ?? null;
```

The field name (`body`) and the class (`ng_article`) are your site's; in the `pascal` naming style the class is
`NgArticle` (and a field `short_body` would be `shortBody`). See [exponential-background.md](exponential-background.md#naming-styles).

## Step 3: parse

```ts
import { parseRichText } from '@exponentialcms/richtext';

const tree = parseRichText(xml); // null, undefined or '' give an empty document
```

The tree is plain, typed data: `{ type: 'document', children: Block[] }`. See
[tree-reference.md](tree-reference.md).

## Step 4: render HTML

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml));
```

Out of the box: every text and attribute is escaped, unsafe addresses are dropped, links into the site keep only
their text, embedded objects are left out. The next steps add what only your application knows.

## Step 5: links into the site

Links in the CMS often point to a node, an object, or an entry of the site's URL table, not to an address. Tell the
renderer your addresses:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml), {
  resolveLink: (link) => {
    if (link.nodeId !== undefined) return `/node/${link.nodeId}`;
    if (link.objectId !== undefined) return `/content/${link.objectId}`;
    return undefined; // keep the stored href
  },
});
```

More: [example 03](../examples/03-links/README.md) and [renderers.md](renderers.md#links).

## Step 6: embedded images

```ts
import { escapeHtml, parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml), {
  renderEmbed: (embed) =>
    embed.objectId === undefined ? null : `<img src="/images/${embed.objectId}/${escapeHtml(embed.size ?? 'medium')}.jpg" alt="">`,
});
```

You return HTML, so escape every value. Loading the image addresses in one query: [example 12](../examples/12-graphql-answer/README.md).

## Step 7: headings in a page

A page usually has its own `<h1>`. Shift the text's headings down one level:

```ts
import { parseRichText, toHtml } from '@exponentialcms/richtext';

const html = toHtml(parseRichText(xml), { headingOffset: 1 });
```

## Step 8: Markdown and text

```ts
import { parseRichText, toMarkdown, toText } from '@exponentialcms/richtext';

const tree = parseRichText(xml);
const markdown = toMarkdown(tree);
const plain = toText(tree);
```

## Step 9: handle broken input

```ts
import { parseRichText, toHtml, XmlParseError } from '@exponentialcms/richtext';

declare const serverHtml: string;
let html: string;
try {
  html = toHtml(parseRichText(xml));
} catch (error) {
  if (!(error instanceof XmlParseError)) throw error;
  html = serverHtml; // ask for `html` together with `xml` as a fallback
}
```

## Where next

| You want to | Read |
|---|---|
| know every element and its output | [tree-reference.md](tree-reference.md) |
| know exactly what each renderer writes | [renderers.md](renderers.md) |
| render with React, Vue, Svelte components | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md#components) |
| understand the safety model | [security.md](security.md) |
| every option | [configuration.md](configuration.md) |
| every export | [api-reference.md](api-reference.md) |
| copy-paste programs | [examples/](../examples/README.md) |
