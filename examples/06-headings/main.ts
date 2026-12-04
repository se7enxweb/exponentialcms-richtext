// Heading levels come from nested sections; a level attribute wins; headingOffset shifts them; anchors become ids.
import assert from 'node:assert/strict';
import { parseRichText, toHtml, toMarkdown } from '@exponentialcms/richtext';
import { headings, show } from '../_samples/documents.js';

const doc = parseRichText(headings);
assert.deepEqual(
  doc.children.map((b) => (b.type === 'heading' ? b.level : 0)),
  [1, 2, 3, 4],
);

const html = toHtml(doc);
show(html);
assert.equal(html, '<h1 id="intro">Intro</h1>\n<h2>Details</h2>\n<h3>Fine print</h3>\n<h4>Set by hand</h4>');

// the page has its own <h1>: start the text at <h2>; levels never pass 6
assert.equal(toHtml(doc, { headingOffset: 1 }), '<h2 id="intro">Intro</h2>\n<h3>Details</h3>\n<h4>Fine print</h4>\n<h5>Set by hand</h5>');
assert.match(toHtml(doc, { headingOffset: 5 }), /^<h6 id="intro">Intro<\/h6>\n<h6>/);
assert.equal(toMarkdown(doc, { headingOffset: 1 }), '## Intro\n\n### Details\n\n#### Fine print\n\n##### Set by hand');

// a level attribute outside 1..6 is clamped
const clamped = parseRichText('<section><header level="9">Deep</header></section>');
assert.equal(toHtml(clamped), '<h6>Deep</h6>');
