# Testing with sample documents

**What this is.** How to test code that renders Exponential rich text: sample stored documents (the "mock" of this
package), asserting output, testing your resolvers, and checking against real texts of a site. **When to use it.**
Unit tests of templates and components, and CI.

Quick example:

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRichText, toHtml } from '@exponentialcms/richtext';

test('a link to a node goes to our route', () => {
  const tree = parseRichText('<section><paragraph><link node_id="60">About</link></paragraph></section>');
  assert.equal(toHtml(tree, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }), '<p><a href="/node/60">About</a></p>');
});
```

## The mock: sample documents

This package never talks to a server, so its "mock" is a set of stored documents that look exactly like what the
server answers as `RichText.xml`. [`examples/_samples/documents.ts`](../examples/_samples/documents.ts) has one per
feature: `article`, `links`, `embeds`, `customTags`, `headings`, `structures`, `tricky`. Copy it into your tests, and
add texts from your own site:

```bash
# one real text, from a test site, as your tests will see it
curl -s https://test.example.com/api/graphql -H 'Content-Type: application/json' \
  -d '{"query":"{ node(urlAlias: \"about\") { ... on ng_article { body { xml } } } }"}' > test/fixtures/about.json
```

Every stored document starts with `<?xml version="1.0" encoding="utf-8"?>` and one `<section>` that declares the
namespaces `image`, `xhtml` and `custom`. A fixture without them works too; real texts have them.

## What to assert

| Test | Assert |
|---|---|
| your template renders the text | the HTML string, exactly, for a small fixture |
| your `resolveLink` | the `href` for each kind of link: `href`, `url_id`, `node_id`, `object_id`, remote ids, with `anchor_name` |
| your `renderEmbed` | the markup for a block and an inline embed; escaping of attribute values with quotes and `<` |
| your `renderCustom` | each custom tag your site defines, block and inline |
| a hostile text | no `<script`, no `javascript:` in the output; your callbacks escape |
| broken input | your fallback on `XmlParseError` |

Exact-string assertions are fine: the output is deterministic and only changes in a major version (or for a bug fix
noted in the changelog).

## Testing escaping in your callbacks

```ts
import assert from 'node:assert/strict';
import { escapeHtml, parseRichText, toHtml } from '@exponentialcms/richtext';

const hostile = parseRichText('<section><custom name="note" custom:title="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;"><paragraph>x</paragraph></custom></section>');
const html = toHtml(hostile, {
  renderCustom: (_name, attributes, children) => `<aside title="${escapeHtml(attributes['custom:title'] ?? '')}">${children}</aside>`,
});
assert.doesNotMatch(html, /<img/);
```

## Snapshot tests

Store the rendered HTML of each fixture and compare on every run. When the package's major version changes, review
the snapshot diff once; within a major version only bug fixes may change it.

## Testing against a site

A fixture only knows what you put in it. Once in a while, render every text of a test site to catch stored forms you
did not expect (a custom tag nobody told you about, an old import). Walk `children` with cursors and call
`parseRichText` on each `xml`; collect `XmlParseError`s and `custom` node names:

```ts
import { parseRichText, type Block } from '@exponentialcms/richtext';

function customNames(blocks: Block[], found = new Set<string>()): Set<string> {
  for (const b of blocks) {
    if (b.type === 'custom') {
      found.add(b.name);
      customNames(b.children, found);
    } else if (b.type === 'list') b.items.forEach((item) => customNames(item, found));
    else if (b.type === 'table') b.rows.flat().forEach((cell) => customNames(cell.children, found));
  }
  return found;
}
console.log(customNames(parseRichText(xml).children));
```

(Inline custom tags sit inside paragraphs; walk `Inline` nodes too for a complete list.)

## The package's own tests

`npm test` runs `test/richtext.test.ts` (parser, renderers, safety, regressions); `npm run examples` runs the 13
examples, each asserting its output; `npm run docs:check` compiles every code block of these documents.
