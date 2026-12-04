// Plain text: excerpts, meta descriptions, search indexes, notifications.
import assert from 'node:assert/strict';
import { parseRichText, toText } from '@exponentialcms/richtext';
import { article, show, structures } from '../_samples/documents.js';

const text = toText(parseRichText(structures));
show(text);
assert.equal(
  text,
  'Line one\nLine two\n\n1. First\n\n2. Second - Nested\n\nDay\tHours\n\nMonday\t9 to 17\n\nClosed on holidays\n\nif (a < b) { return; }',
);

// an excerpt for a meta description: plain text, cut at a word, no markup to break
function excerpt(source: string, max = 60): string {
  const flat = toText(parseRichText(source)).replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
assert.equal(excerpt(article), 'Ten minutes of mobility Start with your neck, then your…');

// text is not HTML: escape it yourself before you write it into a page
assert.equal(toText(parseRichText('<section><paragraph>&lt;b&gt;</paragraph></section>')), '<b>');
