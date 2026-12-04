// Lists (nested), tables (header cells, spans, caption), literals and manual line breaks.
import assert from 'node:assert/strict';
import { parseRichText, toHtml, type TableCell } from '@exponentialcms/richtext';
import { show, structures } from '../_samples/documents.js';

const doc = parseRichText(structures);
const html = toHtml(doc);
show(html);

assert.match(html, /^<p>Line one<br \/>Line two<\/p>/);
assert.match(html, /<ol><li><p>First<\/p><\/li><li><p>Second<\/p>\n<ul><li><p>Nested<\/p><\/li><\/ul><\/li><\/ol>/);
assert.match(html, /<table><caption>Opening hours<\/caption><tbody><tr><th><p>Day<\/p><\/th><th><p>Hours<\/p><\/th><\/tr>/);
assert.match(html, /<td colspan="2"><p>Closed on holidays<\/p><\/td>/);
assert.match(html, /<pre>if \(a &lt; b\) \{ return; \}<\/pre>$/);

const table = doc.children[2];
assert.ok(table?.type === 'table');
const spanning: TableCell | undefined = table.rows[2]?.[0];
assert.equal(spanning?.colspan, 2);
assert.equal(table.caption, 'Opening hours');
const literal = doc.children[3];
assert.ok(literal?.type === 'literal');
assert.equal(literal.className, 'code');
