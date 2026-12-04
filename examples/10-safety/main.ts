// Safety: text and attributes escaped, addresses filtered, hostile documents refused.
import assert from 'node:assert/strict';
import { escapeHtml, MAX_DEPTH, parseRichText, safeHref, toHtml, XmlParseError } from '@exponentialcms/richtext';
import { show, tricky } from '../_samples/documents.js';

// text that looks like markup stays text
const html = toHtml(parseRichText(tricky));
show(html);
assert.match(html, /^<p>&lt;script&gt;alert\(1\)&lt;\/script&gt; and \*stars\*/);

// attributes are escaped too
const quoted = toHtml(parseRichText('<section><paragraph><link href="/a&quot;onmouseover=&quot;x" xhtml:title="&quot;&gt;">t</link></paragraph></section>'));
assert.equal(quoted, '<p><a href="/a&quot;onmouseover=&quot;x" title="&quot;&gt;">t</a></p>');

// addresses: only http, https, mailto, tel and scheme-less addresses pass
const cases: [string, string | null][] = [
  ['https://example.com/', 'https://example.com/'],
  ['  /path?q=1#top ', '/path?q=1#top'],
  ['#section', '#section'],
  ['tel:+491234', 'tel:+491234'],
  ['javascript:alert(1)', null],
  ['JaVa\tScRiPt:alert(1)', null],
  [' \u0001javascript:alert(1)', null],
  ['data:text/html,<script>', null],
  ['vbscript:x', null],
  ['//evil.example', null],
  ['\\\\evil.example', null],
  ['\\/evil.example', null],
  ['ftp://files.example.com/', null],
];
for (const [input, expected] of cases) assert.equal(safeHref(input), expected, JSON.stringify(input));

// escapeHtml for what your renderEmbed/renderCustom write
assert.equal(escapeHtml(`"'<>&`), '&quot;&#39;&lt;&gt;&amp;');

// the XML reader: no DTD, no external entities, bounded nesting
assert.throws(() => parseRichText('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><section>&e;</section>'), XmlParseError);
assert.throws(() => parseRichText('<a>'.repeat(MAX_DEPTH + 1) + '</a>'.repeat(MAX_DEPTH + 1)), XmlParseError);
// an unknown entity is not expanded: it stays as written, and is then escaped
assert.equal(toHtml(parseRichText('<section><paragraph>&nbsp;</paragraph></section>')), '<p>&amp;nbsp;</p>');
