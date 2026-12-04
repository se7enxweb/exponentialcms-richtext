// Links: your resolver decides addresses of links into the site; unsafe addresses never become links.
import assert from 'node:assert/strict';
import { parseRichText, toHtml, toMarkdown, type LinkAttributes } from '@exponentialcms/richtext';
import { links, show } from '../_samples/documents.js';

const doc = parseRichText(links);

// without a resolver: href links work, url_id / node_id / object_id links keep their text only
const plain = toHtml(doc);
assert.match(plain, /<a href="https:\/\/www.example.com\/">our site<\/a>/);
assert.match(plain, /, the shop, /);
assert.match(plain, /<a href="mailto:info@example.com">mail<\/a>/);
assert.doesNotMatch(plain, /javascript/);
assert.match(plain, / and this\./, 'the unsafe link keeps its text');

// with a resolver: the URL table and nodes/objects become addresses of your front end
const urlTable = new Map<number, string>([[296, 'https://shop.example.com/']]);
const seen: LinkAttributes[] = [];
const resolveLink = (link: LinkAttributes): string | null | undefined => {
  seen.push(link);
  if (link.urlId !== undefined) return urlTable.get(link.urlId) ?? null; // null: render the text without a link
  if (link.nodeId !== undefined) return `/node/${link.nodeId}`;
  if (link.objectId !== undefined) return `/content/${link.objectId}`;
  return undefined; // undefined: use href as it is
};
const html = toHtml(doc, { resolveLink });
show(html);
assert.match(html, /<a href="https:\/\/shop.example.com\/" target="_blank" rel="noopener noreferrer">the shop<\/a>/);
assert.match(html, /<a href="\/node\/60#prices">the prices<\/a>/, 'the anchor is appended');
assert.match(html, /<a href="\/content\/58" title="About us">about us<\/a>/);
assert.match(html, /<a id="end"><\/a>/);
assert.deepEqual(seen.find((l) => l.nodeId === 60), { nodeId: 60, anchor: 'prices' });

// a resolver cannot smuggle in an unsafe address: the result passes safeHref too
const hostile = toHtml(doc, { resolveLink: () => 'javascript:alert(1)' });
assert.doesNotMatch(hostile, /javascript/);

// the GraphQL API lists the address of every link: body { xml links { urlId nodeId objectId href anchor } }
const answered = [
  { urlId: 296, href: 'https://shop.example.com/' },
  { nodeId: 60, href: '/prices#prices', anchor: 'prices' },
  { objectId: 58, href: null }, // the reader may not read it: text only
];
const fromApi = toHtml(doc, { links: answered });
assert.match(fromApi, /<a href="https:\/\/shop.example.com\/" target="_blank" rel="noopener noreferrer">the shop<\/a>/);
assert.match(fromApi, /<a href="\/prices#prices">the prices<\/a>/);
assert.doesNotMatch(fromApi, /about us<\/a>/);

// Markdown uses the same resolver
const md = toMarkdown(doc, { resolveLink });
assert.match(md, /\[the prices\]\(\/node\/60#prices\)/);
