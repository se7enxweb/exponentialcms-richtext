// Embedded objects: rendered only by your renderEmbed, which escapes what it writes.
import assert from 'node:assert/strict';
import { escapeHtml, parseRichText, toHtml, toMarkdown, toText, type EmbedAttributes } from '@exponentialcms/richtext';
import { embeds, show } from '../_samples/documents.js';

const doc = parseRichText(embeds);

// without renderEmbed, embeds are left out
assert.equal(toHtml(doc), '<p>Before the image.</p>\n\n<p>An icon  in the text.</p>');

const seen: { attributes: EmbedAttributes; inline: boolean }[] = [];
const html = toHtml(doc, {
  renderEmbed: (attributes, inline) => {
    seen.push({ attributes, inline });
    if (inline) return `<span class="icon" data-node="${attributes.nodeId ?? ''}"></span>`;
    const caption = attributes.raw['custom:caption'] ?? '';
    return `<figure class="align-${escapeHtml(attributes.align ?? 'none')}"><img src="/images/${attributes.objectId ?? 0}/${escapeHtml(attributes.size ?? 'medium')}.jpg" alt="${escapeHtml(caption)}"><figcaption>${escapeHtml(caption)}</figcaption></figure>`;
  },
});
show(html);
assert.match(html, /<figure class="align-right"><img src="\/images\/312\/medium.jpg" alt="The harbour"><figcaption>The harbour<\/figcaption><\/figure>/);
assert.match(html, /An icon <span class="icon" data-node="868"><\/span> in the text\./);
assert.deepEqual(seen.map((s) => s.inline), [false, true]);
assert.deepEqual(seen[0]?.attributes, {
  raw: { view: 'embed', size: 'medium', align: 'right', object_id: '312', 'custom:caption': 'The harbour' },
  objectId: 312,
  view: 'embed',
  size: 'medium',
  align: 'right',
});

// return null to leave one out
assert.doesNotMatch(toHtml(doc, { renderEmbed: () => null }), /figure/);

// Markdown and text never render embeds
assert.doesNotMatch(toMarkdown(doc), /312/);
assert.equal(toText(doc), 'Before the image.\n\nAn icon  in the text.');
