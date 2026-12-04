import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRichText, parseXml, safeHref, toHtml, toMarkdown, toText, XmlParseError } from '../src/index.js';

const NS = 'xmlns:image="http://ez.no/namespaces/ezpublish3/image/" xmlns:xhtml="http://ez.no/namespaces/ezpublish3/xhtml/" xmlns:custom="http://ez.no/namespaces/ezpublish3/custom/"';

const stored = `<?xml version="1.0" encoding="utf-8"?>
<section ${NS}><paragraph>Intro with <strong>bold</strong> &amp; <emphasize>stress</emphasize>.</paragraph><section><header anchor_name="top">Title &lt;1&gt;</header><paragraph><line>First line</line><line>Second line</line></paragraph><paragraph>See <link url_id="296" target="_blank">the site</link>, <link node_id="60">a node</link> and <link href="javascript:alert(1)">this</link>.</paragraph><section><header>Sub</header><paragraph><ul><li><paragraph>One</paragraph></li><li><paragraph>Two</paragraph></li></ul></paragraph><paragraph><table custom:caption="Prices"><tr><th>Item</th><th>Price</th></tr><tr><td xhtml:colspan="2"><paragraph>Free</paragraph></td></tr></table></paragraph><paragraph><embed view="embed" size="medium" object_id="58" /></paragraph><paragraph><literal class="code">a &lt; b</literal></paragraph><paragraph><custom name="factbox" custom:title="Note">Mind it</custom></paragraph></section></section></section>`;

test('the stored XML becomes a typed tree with heading levels from the sections', () => {
  const doc = parseRichText(stored);
  const types = doc.children.map((b) => b.type);
  assert.deepEqual(types, ['paragraph', 'heading', 'paragraph', 'paragraph', 'heading', 'list', 'table', 'embed', 'literal', 'paragraph']);
  assert.deepEqual(doc.children[1], { type: 'heading', level: 1, anchor: 'top', children: [{ type: 'text', value: 'Title <1>' }] });
  assert.equal((doc.children[4] as { level: number }).level, 2);
  const lines = doc.children[2] as { children: unknown[] };
  assert.deepEqual(lines.children, [{ type: 'text', value: 'First line' }, { type: 'break' }, { type: 'text', value: 'Second line' }]);
  const table = doc.children[6] as { rows: { colspan?: number; header: boolean }[][]; caption?: string };
  assert.equal(table.caption, 'Prices');
  assert.equal(table.rows[0]?.[0]?.header, true);
  assert.equal(table.rows[1]?.[0]?.colspan, 2);
  assert.deepEqual((doc.children[7] as { attributes: { objectId?: number; size?: string } }).attributes.objectId, 58);
  assert.deepEqual(parseRichText(''), { type: 'document', children: [] });
  assert.deepEqual(parseRichText(null), { type: 'document', children: [] });
});

test('HTML: escaped, links resolved by you, unsafe addresses dropped, embeds by you', () => {
  const html = toHtml(parseRichText(stored), {
    resolveLink: (l) => (l.urlId === 296 ? 'https://example.com/' : l.nodeId ? `/node/${l.nodeId}` : undefined),
    renderEmbed: (e) => `<figure data-object="${e.objectId ?? ''}"></figure>`,
  });
  assert.match(html, /<p>Intro with <strong>bold<\/strong> &amp; <em>stress<\/em>\.<\/p>/);
  assert.match(html, /<h1 id="top">Title &lt;1&gt;<\/h1>/);
  assert.match(html, /<p>First line<br \/>Second line<\/p>/);
  assert.match(html, /<a href="https:\/\/example.com\/" target="_blank" rel="noopener noreferrer">the site<\/a>/);
  assert.match(html, /<a href="\/node\/60">a node<\/a>/);
  assert.doesNotMatch(html, /javascript/);
  assert.match(html, / and this\./, 'an unsafe link keeps its text');
  assert.match(html, /<ul><li><p>One<\/p><\/li><li><p>Two<\/p><\/li><\/ul>/);
  assert.match(html, /<table><caption>Prices<\/caption><tbody><tr><th><p>Item<\/p><\/th>|<th>Item<\/th>/);
  assert.match(html, /<td colspan="2"><p>Free<\/p><\/td>/);
  assert.match(html, /<figure data-object="58"><\/figure>/);
  assert.match(html, /<pre>a &lt; b<\/pre>/);
  assert.match(html, /<span data-custom="factbox">Mind it<\/span>/);
  assert.doesNotMatch(toHtml(parseRichText(stored)), /figure|href="\/node/, 'without resolvers: no embed, url_id and node links keep their text');
});

test('plain text and Markdown', () => {
  const doc = parseRichText(stored);
  const text = toText(doc);
  assert.match(text, /^Intro with bold & stress\.\n\nTitle <1>\n\nFirst line\nSecond line/);
  assert.match(text, /- One\n\n- Two/);
  const md = toMarkdown(doc, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) });
  assert.match(md, /^Intro with \*\*bold\*\* & \*stress\*\./);
  assert.match(md, /# Title \\<1\\>/);
  assert.match(md, /## Sub/);
  assert.match(md, /\[a node\]\(\/node\/60\)/);
  assert.match(md, /- One\n- Two/);
  assert.match(md, /\| Item \| Price \|\n\| --- \| --- \|\n\| Free \|/);
  assert.match(md, /```\na < b\n```/);
});

test('safe addresses only', () => {
  assert.equal(safeHref('https://example.com/a'), 'https://example.com/a');
  assert.equal(safeHref('/path?x=1#y'), '/path?x=1#y');
  assert.equal(safeHref('mailto:a@example.com'), 'mailto:a@example.com');
  assert.equal(safeHref('JaVa\tScRiPt:alert(1)'), null);
  assert.equal(safeHref(' javascript:alert(1)'), null);
  assert.equal(safeHref('data:text/html,x'), null);
  assert.equal(safeHref('//evil.example.com'), null);
  assert.equal(safeHref('relative/page'), 'relative/page');
});

test('the XML reader refuses what it does not read', () => {
  assert.throws(() => parseXml('<a><b></a>'), XmlParseError);
  assert.throws(() => parseXml('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><a>&e;</a>'), XmlParseError);
  assert.throws(() => parseXml('<a>'), XmlParseError);
  const parsed = parseXml('<a x=\'1\' y="&#65;&#x42;"><![CDATA[<raw>]]><!-- c --></a>');
  assert.deepEqual({ ...parsed.attributes }, { x: '1', y: 'AB' });
  assert.deepEqual(parsed.children, [{ type: 'text', value: '<raw>' }]);
});

test('review fixes: block custom tags, backslash hosts, depth, markdown escapes, __proto__', () => {
  const doc = parseRichText('<section><paragraph>Before<custom name="factbox"><paragraph>Inside</paragraph></custom>After <custom name="u">x</custom></paragraph></section>');
  assert.deepEqual(doc.children.map((b) => b.type), ['paragraph', 'custom', 'paragraph']);
  assert.equal(toHtml(doc), '<p>Before</p>\n<div data-custom="factbox"><p>Inside</p></div>\n<p>After <span data-custom="u">x</span></p>');
  assert.equal(safeHref('\\/evil.example.com'), null);
  assert.equal(safeHref('\\\\evil.example.com'), null);
  assert.throws(() => parseXml('<a>'.repeat(300) + '</a>'.repeat(300)), XmlParseError);
  assert.doesNotThrow(() => parseXml('<a>'.repeat(200) + '</a>'.repeat(200)));
  const md = toMarkdown(parseRichText('<section><paragraph>see!<link href="/p">pic</link></paragraph><paragraph>- not a list</paragraph><paragraph>1. not a number</paragraph></section>'));
  assert.match(md, /see\\!\[pic\]\(\/p\)/);
  assert.match(md, /^\\- not a list$/m);
  assert.match(md, /^1\\\. not a number$/m);
  assert.equal(parseXml('<a __proto__="x" />').attributes['__proto__'], 'x');
});

test('toMarkdown encodes parentheses, angle brackets and whitespace in link addresses', () => {
  const md = toMarkdown(parseRichText('<section><paragraph><link href="/wiki/Foo_(bar) <x> y">x</link></paragraph></section>'));
  assert.equal(md, '[x](/wiki/Foo_%28bar%29%20%3Cx%3E%20y)');
  // a ) can no longer end the link early: the destination is one token without ( ) < > or spaces
  const destination = /\]\(([^)]*)\)$/.exec(md)?.[1] ?? '';
  assert.doesNotMatch(destination, /[()<>\s]/);
});
