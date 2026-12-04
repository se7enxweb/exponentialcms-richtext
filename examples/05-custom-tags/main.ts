// Custom tags: kept with their attributes; a block when they hold blocks, else inline; rendered by renderCustom.
import assert from 'node:assert/strict';
import { escapeHtml, parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';
import { customTags, show } from '../_samples/documents.js';

const doc = parseRichText(customTags);
// the factbox holds a paragraph, so it is lifted out of the paragraph as a block; the underline stays inline
assert.deepEqual(doc.children.map((b) => b.type), ['paragraph', 'custom', 'paragraph']);
const factbox = doc.children[1];
assert.ok(factbox?.type === 'custom');
assert.equal(factbox.name, 'factbox');
assert.equal(factbox.attributes['custom:title'], 'Did you know?');

// the default: a div (block) or a span (inline) with data-custom
assert.equal(
  toHtml(doc),
  '<p>Read this</p>\n<div data-custom="factbox"><p>Water is <strong>wet</strong>.</p></div>\n<p>and <span data-custom="underline">this</span>.</p>',
);

// your own markup per tag; childrenHtml is already rendered and escaped
const html = toHtml(doc, {
  renderCustom: (name, attributes, childrenHtml, inline) => {
    if (name === 'factbox' && !inline) {
      return `<aside class="factbox"><h4>${escapeHtml(attributes['custom:title'] ?? '')}</h4>${childrenHtml}</aside>`;
    }
    if (name === 'underline' && inline) return `<u>${childrenHtml}</u>`;
    return childrenHtml; // an unknown tag: keep its content, drop the wrapper
  },
});
show(html);
assert.match(html, /<aside class="factbox"><h4>Did you know\?<\/h4><p>Water is <strong>wet<\/strong>\.<\/p><\/aside>/);
assert.match(html, /<p>and <u>this<\/u>\.<\/p>/);

// Markdown and text keep the content of custom tags
assert.equal(toMarkdown(doc), 'Read this\n\nWater is **wet**.\n\nand this.');
assert.equal(toText(doc), 'Read this\n\nWater is wet.\n\nand this.');

// an element the tree does not know (a newer kernel's) is kept as custom under its element name. Directly inside a
// paragraph or a section it is a block; inside an inline element (strong, link ...) it stays inline.
const unknown = parseRichText('<section><paragraph>a <mark>b</mark></paragraph><figure-x>c</figure-x><paragraph><strong><mark>d</mark></strong></paragraph></section>');
assert.equal(
  toHtml(unknown),
  '<p>a </p>\n<div data-custom="mark"><p>b</p></div>\n<div data-custom="figure-x"><p>c</p></div>\n<p><strong><span data-custom="mark">d</span></strong></p>',
);
