// From a GraphQL answer to a page: ask for xml, collect embed ids for a second query, render with resolvers.
import assert from 'node:assert/strict';
import { escapeHtml, parseRichText, toHtml, type Block, type EmbedAttributes, type Inline } from '@exponentialcms/richtext';
import { embeds, show } from '../_samples/documents.js';

// What `{ node(urlAlias: "harbour") { name ... on ng_article { body { xml } } } }` answers (here: a fixed answer).
const answer: { node: { name: string; body: { xml: string | null } | null } | null } = {
  node: { name: 'The harbour', body: { xml: embeds } },
};

const doc = parseRichText(answer.node?.body?.xml); // null or '' is an empty document

// 1. collect the embedded objects, to load them in one query
function embedsOf(blocks: Block[]): EmbedAttributes[] {
  const inline = (nodes: Inline[]): EmbedAttributes[] =>
    nodes.flatMap((n) => (n.type === 'embed' ? [n.attributes] : 'children' in n ? inline(n.children) : []));
  return blocks.flatMap((b): EmbedAttributes[] => {
    switch (b.type) {
      case 'embed': return [b.attributes];
      case 'paragraph': case 'heading': return inline(b.children);
      case 'list': return b.items.flatMap(embedsOf);
      case 'table': return b.rows.flat().flatMap((cell) => embedsOf(cell.children));
      case 'custom': return embedsOf(b.children);
      case 'literal': return [];
    }
  });
}
const found = embedsOf(doc.children);
assert.deepEqual(found.map((e) => e.objectId ?? e.nodeId), [312, 868]);

// 2. the second query would be: { a: content(id: 312) { ... on image { image { variations(aliases: ["medium"]) { url } } } } ... }
const images = new Map<number, string>([[312, 'https://cms.example.com/var/site/storage/images/harbour-medium.jpg']]);

// 3. render with what you loaded
const html = toHtml(doc, {
  renderEmbed: (embed, inline) => {
    const src = embed.objectId !== undefined ? images.get(embed.objectId) : undefined;
    if (!src || inline) return null;
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(embed.raw['custom:caption'] ?? '')}">`;
  },
});
show(`<h1>${escapeHtml(answer.node?.name ?? '')}</h1>\n${html}`);
assert.match(html, /<img src="https:\/\/cms.example.com\/var\/site\/storage\/images\/harbour-medium.jpg" alt="The harbour">/);
assert.deepEqual(parseRichText(null), { type: 'document', children: [] });
