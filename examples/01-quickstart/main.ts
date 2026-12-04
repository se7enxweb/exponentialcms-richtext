// The 30-second start: parse the stored XML once, render it three ways.
import assert from 'node:assert/strict';
import { parseRichText, toHtml, toMarkdown, toText } from '@exponentialcms/richtext';
import { article, show } from '../_samples/documents.js';

const doc = parseRichText(article); // the `xml` of a RichText field

const html = toHtml(doc);
const markdown = toMarkdown(doc);
const text = toText(doc);
show(html, '\n---\n', markdown, '\n---\n', text);

assert.equal(
  html,
  '<h1>Ten minutes of mobility</h1>\n<p>Start with your <strong>neck</strong>, then your <em>shoulders</em>.</p>\n<p>Breathe out &amp; relax.</p>',
);
assert.equal(markdown, '# Ten minutes of mobility\n\nStart with your **neck**, then your *shoulders*.\n\nBreathe out & relax.');
assert.equal(text, 'Ten minutes of mobility\n\nStart with your neck, then your shoulders.\n\nBreathe out & relax.');
