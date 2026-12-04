// Markdown for editors, search and AI tools: escaped text, links, lists, pipe tables, fenced literals.
import assert from 'node:assert/strict';
import { parseRichText, toMarkdown } from '@exponentialcms/richtext';
import { show, structures, tricky } from '../_samples/documents.js';

const md = toMarkdown(parseRichText(structures));
show(md);
assert.equal(
  md,
  [
    'Line one  \nLine two',
    '1. First\n2. Second\n   - Nested',
    '| Day | Hours |\n| --- | --- |\n| Monday | 9 to 17 |\n| Closed on holidays |',
    '```\nif (a < b) { return; }\n```',
  ].join('\n\n'),
);

// characters that would be Markdown syntax are escaped, so text stays text
const escaped = toMarkdown(parseRichText(tricky));
show(escaped);
assert.equal(escaped, '\\<script\\>alert(1)\\</script\\> and \\*stars\\* and \\[brackets\\](x)\n\n\\- not a list\n\n1\\. not a number');

// a literal that holds a fence cannot close the code block early
const fenced = toMarkdown(parseRichText('<section><literal>```\nrm -rf\n```</literal></section>'));
assert.equal(fenced.split('\n').filter((line) => line === '```').length, 2);

// whitespace, parentheses and angle brackets in a link address are percent-encoded: no address ends a link early
const link = toMarkdown(parseRichText('<section><paragraph><link href="/a b">x</link></paragraph></section>'));
assert.equal(link, '[x](/a%20b)');
const wiki = toMarkdown(parseRichText('<section><paragraph><link href="/wiki/Foo_(bar)">x</link></paragraph></section>'));
assert.equal(wiki, '[x](/wiki/Foo_%28bar%29)');
